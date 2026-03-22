from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from database import get_db
from models import Scan, Vulnerability, User
from schemas import DashboardStats
from auth import get_current_user
from datetime import datetime, timedelta

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
async def get_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_scans = db.query(Scan).filter(Scan.user_id == current_user.id).count()

    # Get all scan IDs for this user
    user_scan_ids = [s.id for s in db.query(Scan.id).filter(Scan.user_id == current_user.id).all()]

    open_vulns = db.query(Vulnerability).filter(
        Vulnerability.scan_id.in_(user_scan_ids),
        Vulnerability.status == "open"
    ).count() if user_scan_ids else 0

    fixed_issues = db.query(Vulnerability).filter(
        Vulnerability.scan_id.in_(user_scan_ids),
        Vulnerability.status == "fixed"
    ).count() if user_scan_ids else 0

    # Average risk score
    avg_risk = db.query(func.avg(Scan.risk_score)).filter(
        Scan.user_id == current_user.id,
        Scan.status == "completed"
    ).scalar() or 0.0

    # Scans today
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    scans_today = db.query(Scan).filter(
        Scan.user_id == current_user.id,
        Scan.created_at >= today_start
    ).count()

    # Severity counts
    severity_counts = {}
    if user_scan_ids:
        for severity in ["critical", "high", "medium", "low"]:
            count = db.query(Vulnerability).filter(
                Vulnerability.scan_id.in_(user_scan_ids),
                Vulnerability.severity == severity,
                Vulnerability.status == "open"
            ).count()
            severity_counts[severity] = count

    return DashboardStats(
        total_scans=total_scans,
        open_vulnerabilities=open_vulns,
        fixed_issues=fixed_issues,
        avg_risk_score=round(float(avg_risk), 1),
        scans_today=scans_today,
        critical_count=severity_counts.get("critical", 0),
        high_count=severity_counts.get("high", 0),
        medium_count=severity_counts.get("medium", 0),
        low_count=severity_counts.get("low", 0)
    )


@router.get("/trends")
async def get_trends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    days: int = 30
):
    since = datetime.utcnow() - timedelta(days=days)

    scans = db.query(Scan).filter(
        Scan.user_id == current_user.id,
        Scan.created_at >= since,
        Scan.status == "completed"
    ).order_by(Scan.created_at).all()

    return {
        "trends": [
            {
                "date": scan.created_at.isoformat(),
                "risk_score": scan.risk_score,
                "target": scan.target_url
            }
            for scan in scans
        ]
    }
