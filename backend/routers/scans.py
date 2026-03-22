from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from database import get_db
from models import Scan, Vulnerability, ScanLog, User
from schemas import ScanCreate, ScanResponse, ScanDetailResponse, VulnerabilityResponse
from auth import get_current_user
from config import settings
from datetime import datetime, timedelta
import uuid
import io

router = APIRouter()


@router.post("/start", response_model=ScanResponse)
async def start_scan(
    scan_data: ScanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not scan_data.consent_given:
        raise HTTPException(status_code=400, detail="Consent is required to perform a scan")

    # Rate limiting — Pro users have unlimited scans
    if not current_user.is_pro:
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        scans_today = db.query(Scan).filter(
            Scan.user_id == current_user.id,
            Scan.created_at >= today_start
        ).count()

        if scans_today >= settings.MAX_SCANS_PER_DAY:
            raise HTTPException(
                status_code=429,
                detail=f"Daily scan limit of {settings.MAX_SCANS_PER_DAY} reached. Upgrade to Pro for unlimited scans."
            )

    # Create scan record
    scan = Scan(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        target_url=scan_data.target_url,
        target_type=scan_data.target_type,
        scan_type=scan_data.scan_type,
        consent_given=scan_data.consent_given,
        status="queued",
        share_token=str(uuid.uuid4())
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)

    # Queue the scan task
    from tasks import execute_scan
    execute_scan.delay(scan.id)

    return ScanResponse(
        id=scan.id,
        user_id=scan.user_id,
        target_url=scan.target_url,
        target_type=scan.target_type,
        scan_type=scan.scan_type,
        status=scan.status,
        risk_score=scan.risk_score or 0.0,
        created_at=scan.created_at,
        completed_at=scan.completed_at,
        share_token=scan.share_token
    )


@router.get("/", response_model=list[ScanResponse])
async def list_scans(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 20,
    offset: int = 0
):
    scans = db.query(Scan).filter(
        Scan.user_id == current_user.id
    ).order_by(desc(Scan.created_at)).offset(offset).limit(limit).all()

    result = []
    for scan in scans:
        vuln_count = db.query(Vulnerability).filter(Vulnerability.scan_id == scan.id).count()
        result.append(ScanResponse(
            id=scan.id,
            user_id=scan.user_id,
            target_url=scan.target_url,
            target_type=scan.target_type,
            scan_type=scan.scan_type,
            status=scan.status,
            risk_score=scan.risk_score or 0.0,
            created_at=scan.created_at,
            completed_at=scan.completed_at,
            vulnerability_count=vuln_count,
            share_token=scan.share_token
        ))
    return result


@router.get("/{scan_id}", response_model=ScanDetailResponse)
async def get_scan(
    scan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.user_id == current_user.id
    ).first()

    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    vulnerabilities = db.query(Vulnerability).filter(
        Vulnerability.scan_id == scan_id
    ).order_by(
        Vulnerability.severity
    ).all()

    logs = db.query(ScanLog).filter(
        ScanLog.scan_id == scan_id
    ).order_by(ScanLog.timestamp).all()

    vuln_responses = [
        VulnerabilityResponse(
            id=v.id,
            scan_id=v.scan_id,
            module=v.module,
            title=v.title,
            description=v.description,
            severity=v.severity,
            file_path=v.file_path,
            line_number=v.line_number,
            cve_id=v.cve_id,
            fix_suggestion=v.fix_suggestion,
            status=v.status,
            created_at=v.created_at
        ) for v in vulnerabilities
    ]

    return ScanDetailResponse(
        scan=ScanResponse(
            id=scan.id,
            user_id=scan.user_id,
            target_url=scan.target_url,
            target_type=scan.target_type,
            scan_type=scan.scan_type,
            status=scan.status,
            risk_score=scan.risk_score or 0.0,
            created_at=scan.created_at,
            completed_at=scan.completed_at,
            vulnerability_count=len(vulnerabilities),
            share_token=scan.share_token
        ),
        vulnerabilities=vuln_responses,
        logs=[{"message": l.message, "level": l.level, "timestamp": l.timestamp.isoformat()} for l in logs]
    )


@router.get("/{scan_id}/report")
async def get_report(
    scan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.user_id == current_user.id
    ).first()

    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    vulnerabilities = db.query(Vulnerability).filter(
        Vulnerability.scan_id == scan_id
    ).all()

    # Generate PDF report
    pdf_bytes = generate_pdf_report(scan, vulnerabilities)

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=vulnscout-report-{scan_id[:8]}.pdf"}
    )


@router.post("/{scan_id}/fix")
async def generate_fix(
    scan_id: str,
    vulnerability_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.user_id == current_user.id
    ).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    vuln = db.query(Vulnerability).filter(
        Vulnerability.id == vulnerability_id,
        Vulnerability.scan_id == scan_id
    ).first()
    if not vuln:
        raise HTTPException(status_code=404, detail="Vulnerability not found")

    if vuln.fix_suggestion:
        return {"fix_suggestion": vuln.fix_suggestion}

    from scanner.gemini_ai import generate_fix as ai_generate_fix
    fix = ai_generate_fix({
        "title": vuln.title,
        "severity": vuln.severity,
        "description": vuln.description or "",
        "file_path": vuln.file_path,
        "line_number": vuln.line_number
    })

    vuln.fix_suggestion = fix
    db.commit()

    return {"fix_suggestion": fix}


@router.post("/{scan_id}/vulnerabilities/{vuln_id}/mark-fixed")
async def mark_fixed(
    scan_id: str,
    vuln_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.user_id == current_user.id
    ).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    vuln = db.query(Vulnerability).filter(
        Vulnerability.id == vuln_id,
        Vulnerability.scan_id == scan_id
    ).first()
    if not vuln:
        raise HTTPException(status_code=404, detail="Vulnerability not found")

    vuln.status = "fixed"
    db.commit()

    return {"status": "fixed", "vulnerability_id": vuln_id}


@router.delete("/{scan_id}")
async def delete_scan(
    scan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    scan = db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.user_id == current_user.id
    ).first()

    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    db.delete(scan)
    db.commit()

    return {"message": "Scan deleted successfully"}


def generate_pdf_report(scan, vulnerabilities):
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.colors import HexColor, black, white
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.units import inch
    from reportlab.lib.enums import TA_CENTER, TA_LEFT
    import io

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=72)

    styles = getSampleStyleSheet()
    story = []

    # Title
    title_style = ParagraphStyle('title', parent=styles['Title'], fontSize=24, textColor=HexColor('#6366f1'))
    story.append(Paragraph("VulnScout Security Report", title_style))
    story.append(Spacer(1, 0.2 * inch))

    # Metadata
    meta_data = [
        ["Target:", scan.target_url],
        ["Scan Type:", scan.scan_type],
        ["Status:", scan.status],
        ["Risk Score:", f"{scan.risk_score:.1f}/100"],
        ["Date:", scan.created_at.strftime("%Y-%m-%d %H:%M UTC")],
    ]

    meta_table = Table(meta_data, colWidths=[1.5 * inch, 4 * inch])
    meta_table.setStyle(TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 0.3 * inch))

    # Severity summary
    story.append(Paragraph("Vulnerability Summary", styles['Heading2']))
    severity_counts = {}
    for v in vulnerabilities:
        severity_counts[v.severity] = severity_counts.get(v.severity, 0) + 1

    summary_data = [["Severity", "Count"]]
    for sev in ["critical", "high", "medium", "low", "info"]:
        if severity_counts.get(sev, 0) > 0:
            summary_data.append([sev.capitalize(), str(severity_counts.get(sev, 0))])

    summary_table = Table(summary_data, colWidths=[2 * inch, 2 * inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), HexColor('#6366f1')),
        ('TEXTCOLOR', (0, 0), (-1, 0), white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [HexColor('#f9fafb'), white]),
        ('BOX', (0, 0), (-1, -1), 0.5, black),
        ('GRID', (0, 0), (-1, -1), 0.25, HexColor('#e5e7eb')),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 0.3 * inch))

    # Vulnerabilities list
    story.append(Paragraph("Vulnerabilities", styles['Heading2']))

    for i, vuln in enumerate(vulnerabilities[:50]):  # Limit to 50 for PDF
        severity_colors = {
            "critical": "#ef4444", "high": "#f97316",
            "medium": "#eab308", "low": "#3b82f6", "info": "#6b7280"
        }
        color = severity_colors.get(vuln.severity, "#6b7280")

        vuln_style = ParagraphStyle(f'vuln_{i}', parent=styles['Normal'],
                                    fontSize=11, textColor=HexColor(color))
        story.append(Paragraph(f"[{vuln.severity.upper()}] {vuln.title}", vuln_style))

        if vuln.file_path:
            story.append(Paragraph(f"Location: {vuln.file_path}:{vuln.line_number or ''}", styles['Normal']))

        if vuln.description:
            story.append(Paragraph(vuln.description[:500], styles['Normal']))

        if vuln.fix_suggestion:
            fix_style = ParagraphStyle('fix', parent=styles['Normal'], fontSize=9, textColor=HexColor('#374151'))
            story.append(Paragraph(f"Fix: {vuln.fix_suggestion[:300]}...", fix_style))

        story.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#e5e7eb')))
        story.append(Spacer(1, 0.1 * inch))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
