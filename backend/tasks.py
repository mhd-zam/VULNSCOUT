from celery_app import celery_app
from database import SessionLocal
from models import Scan, ScanLog, Vulnerability
from scanner.orchestrator import run_scan
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, name="tasks.execute_scan")
def execute_scan(self, scan_id: str):
    db = SessionLocal()
    try:
        scan = db.query(Scan).filter(Scan.id == scan_id).first()
        if not scan:
            logger.error(f"Scan {scan_id} not found")
            return

        # Update status to running
        scan.status = "running"
        db.commit()

        add_log(db, scan_id, "Scan started", "info")

        # Run the actual scan
        results = run_scan(
            scan_id=scan_id,
            target_url=scan.target_url,
            target_type=scan.target_type,
            scan_type=scan.scan_type,
            db=db
        )

        # Save vulnerabilities
        total_score = 0
        severity_weights = {"critical": 10, "high": 7, "medium": 4, "low": 1, "info": 0}

        for vuln_data in results.get("vulnerabilities", []):
            vuln = Vulnerability(
                scan_id=scan_id,
                module=vuln_data.get("module", "unknown"),
                title=vuln_data.get("title", "Unknown Vulnerability"),
                description=vuln_data.get("description", ""),
                severity=vuln_data.get("severity", "info"),
                file_path=vuln_data.get("file_path"),
                line_number=vuln_data.get("line_number"),
                cve_id=vuln_data.get("cve_id"),
                status="open"
            )
            db.add(vuln)
            total_score += severity_weights.get(vuln_data.get("severity", "info"), 0)

        db.flush()

        # Calculate risk score (0-100)
        vuln_count = len(results.get("vulnerabilities", []))
        risk_score = min(100, total_score * 2) if vuln_count > 0 else 0

        scan.status = "completed"
        scan.risk_score = risk_score
        scan.completed_at = datetime.utcnow()
        db.commit()

        add_log(db, scan_id, f"Scan completed. Found {vuln_count} vulnerabilities. Risk score: {risk_score}", "info")

        # Generate AI fix suggestions after scan
        generate_fix_suggestions.delay(scan_id)

    except Exception as e:
        logger.error(f"Scan {scan_id} failed: {str(e)}")
        if db:
            scan = db.query(Scan).filter(Scan.id == scan_id).first()
            if scan:
                scan.status = "failed"
                scan.error_message = str(e)
                scan.completed_at = datetime.utcnow()
                db.commit()
            add_log(db, scan_id, f"Scan failed: {str(e)}", "error")
    finally:
        db.close()


@celery_app.task(name="tasks.generate_fix_suggestions")
def generate_fix_suggestions(scan_id: str):
    db = SessionLocal()
    try:
        from scanner.gemini_ai import generate_fix

        vulnerabilities = db.query(Vulnerability).filter(
            Vulnerability.scan_id == scan_id,
            Vulnerability.fix_suggestion == None
        ).all()

        for vuln in vulnerabilities:
            try:
                fix = generate_fix({
                    "title": vuln.title,
                    "severity": vuln.severity,
                    "description": vuln.description or "",
                    "file_path": vuln.file_path,
                    "line_number": vuln.line_number
                })
                vuln.fix_suggestion = fix
                db.commit()
            except Exception as e:
                logger.warning(f"Failed to generate fix for vuln {vuln.id}: {e}")

        add_log(db, scan_id, "AI fix suggestions generated", "info")
    except Exception as e:
        logger.error(f"Fix generation failed for scan {scan_id}: {e}")
    finally:
        db.close()


def add_log(db, scan_id: str, message: str, level: str = "info"):
    log = ScanLog(scan_id=scan_id, message=message, level=level)
    db.add(log)
    db.commit()
