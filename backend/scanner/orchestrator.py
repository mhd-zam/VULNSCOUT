import os
import shutil
import tempfile
import logging
from typing import Optional
from sqlalchemy.orm import Session
from models import ScanLog

logger = logging.getLogger(__name__)


def add_log(db: Session, scan_id: str, message: str, level: str = "info"):
    log = ScanLog(scan_id=scan_id, message=message, level=level)
    db.add(log)
    db.commit()


def run_scan(scan_id: str, target_url: str, target_type: str, scan_type: str, db: Session) -> dict:
    vulnerabilities = []
    workspace = None

    try:
        workspace = tempfile.mkdtemp(prefix=f"vulnscout_{scan_id[:8]}_")
        logger.info(f"Created workspace: {workspace}")

        if target_type == "github":
            add_log(db, scan_id, f"Cloning repository: {target_url}")
            workspace = clone_repository(target_url, workspace, db, scan_id)

        if scan_type in ["full", "quick", "code_only"] and target_type in ["github", "code"]:
            # Run SAST
            add_log(db, scan_id, "Running SAST analysis...")
            from scanner.sast_scanner import run_sast_scan
            sast_results = run_sast_scan(workspace)
            vulnerabilities.extend(sast_results)
            add_log(db, scan_id, f"SAST: Found {len(sast_results)} issues")

            # Run secret detection
            add_log(db, scan_id, "Running secret detection...")
            from scanner.secret_scanner import run_secret_scan
            secret_results = run_secret_scan(workspace)
            vulnerabilities.extend(secret_results)
            add_log(db, scan_id, f"Secrets: Found {len(secret_results)} issues")

        if scan_type in ["full", "code_only"] and target_type in ["github", "code"]:
            # Run dependency scan
            add_log(db, scan_id, "Scanning dependencies...")
            from scanner.dependency_scanner import run_dependency_scan
            dep_results = run_dependency_scan(workspace)
            vulnerabilities.extend(dep_results)
            add_log(db, scan_id, f"Dependencies: Found {len(dep_results)} issues")

            # Run AI pattern detection
            add_log(db, scan_id, "Running AI code pattern detection...")
            from scanner.ai_pattern_scanner import run_ai_pattern_scan
            ai_results = run_ai_pattern_scan(workspace)
            vulnerabilities.extend(ai_results)
            add_log(db, scan_id, f"AI Patterns: Found {len(ai_results)} issues")

        if scan_type in ["full", "headers_only"] and target_type == "domain":
            # Run headers scan
            add_log(db, scan_id, "Scanning HTTP security headers...")
            from scanner.headers_scanner import run_headers_scan
            header_results = run_headers_scan(target_url)
            vulnerabilities.extend(header_results)
            add_log(db, scan_id, f"Headers: Found {len(header_results)} issues")

        if target_type == "domain" and scan_type in ["full", "quick"]:
            # Comprehensive domain intelligence scan
            add_log(db, scan_id, "Running domain intelligence scan (tech stack, cookies, DNS, ports, content, spam analysis)...")
            from scanner.domain_intel_scanner import run_domain_intel_scan
            intel_results = run_domain_intel_scan(target_url)
            vulnerabilities.extend(intel_results)
            add_log(db, scan_id, f"Domain Intel: Found {len(intel_results)} issues")

        return {"vulnerabilities": vulnerabilities}

    except Exception as e:
        logger.error(f"Scan orchestration error: {e}")
        raise
    finally:
        if workspace and os.path.exists(workspace):
            try:
                shutil.rmtree(workspace)
            except Exception:
                pass


def clone_repository(url: str, workspace: str, db: Session, scan_id: str) -> str:
    import git
    repo_dir = os.path.join(workspace, "repo")

    # Normalize GitHub URLs — strip any sub-paths (e.g. /tree/main) to get the repo root
    clone_url = url
    if "github.com" in url:
        # Extract just the owner/repo part
        import re
        match = re.match(r'(https?://github\.com/[^/]+/[^/]+?)(?:\.git)?(?:/.*)?$', url)
        if match:
            clone_url = match.group(1) + ".git"

    try:
        git.Repo.clone_from(clone_url, repo_dir, depth=1, env={"GIT_TERMINAL_PROMPT": "0"})
        add_log(db, scan_id, "Repository cloned successfully")
        return repo_dir
    except Exception as e:
        add_log(db, scan_id, f"Clone failed: {str(e)}", "error")
        raise RuntimeError(f"Failed to clone repository: {str(e)}")
