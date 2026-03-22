import os
import json
import subprocess
import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

SEVERITY_MAP = {
    "ERROR": "high",
    "WARNING": "medium",
    "INFO": "info",
    "HIGH": "high",
    "MEDIUM": "medium",
    "LOW": "low",
    "CRITICAL": "critical"
}

# Path to the bundled local semgrep rules
LOCAL_RULES = os.path.join(os.path.dirname(__file__), "semgrep_rules.yaml")


def run_sast_scan(workspace: str) -> List[Dict]:
    vulnerabilities = []

    semgrep_results = run_semgrep(workspace)
    vulnerabilities.extend(semgrep_results)

    bandit_results = run_bandit(workspace)
    vulnerabilities.extend(bandit_results)

    return vulnerabilities


def run_semgrep(workspace: str) -> List[Dict]:
    vulnerabilities = []

    # Use local rules file first (no network/auth needed), then try auto config
    configs = [LOCAL_RULES]
    if not os.path.exists(LOCAL_RULES):
        logger.warning("Local semgrep rules file not found, skipping semgrep")
        return []

    for config in configs:
        try:
            result = subprocess.run(
                [
                    "semgrep",
                    "--config", config,
                    "--json",
                    "--no-git-ignore",
                    "--metrics=off",
                    "--timeout", "30",
                    "--max-memory", "512",
                    workspace
                ],
                capture_output=True,
                text=True,
                timeout=120
            )

            output = result.stdout
            if not output:
                if result.stderr:
                    logger.warning(f"Semgrep error: {result.stderr[:500]}")
                continue

            try:
                data = json.loads(output)
                results = data.get("results", [])

                for finding in results:
                    severity = SEVERITY_MAP.get(
                        finding.get("extra", {}).get("severity", "WARNING").upper(),
                        "medium"
                    )

                    file_path = finding.get("path", "")
                    if workspace in file_path:
                        file_path = file_path.replace(workspace, "").lstrip("/")

                    vulnerabilities.append({
                        "module": "sast_scanner",
                        "title": finding.get("check_id", "Security Issue").split(".")[-1].replace("-", " ").title(),
                        "description": finding.get("extra", {}).get("message", "Security vulnerability detected"),
                        "severity": severity,
                        "file_path": file_path,
                        "line_number": finding.get("start", {}).get("line"),
                    })
            except json.JSONDecodeError as e:
                logger.warning(f"Semgrep JSON parse error: {e}")

        except subprocess.TimeoutExpired:
            logger.warning(f"Semgrep timed out for config {config}")
        except FileNotFoundError:
            logger.warning("semgrep not installed, skipping SAST scan")
            break
        except Exception as e:
            logger.error(f"Semgrep scan failed: {e}")

    return vulnerabilities


def run_bandit(workspace: str) -> List[Dict]:
    vulnerabilities = []

    has_python = False
    for root, dirs, files in os.walk(workspace):
        dirs[:] = [d for d in dirs if d not in ['.git', '__pycache__', 'venv', '.venv', 'node_modules']]
        for file in files:
            if file.endswith('.py'):
                has_python = True
                break
        if has_python:
            break

    if not has_python:
        return []

    try:
        result = subprocess.run(
            ["bandit", "-r", workspace, "-f", "json", "-ll", "--exclude", ".git,venv,.venv,__pycache__"],
            capture_output=True,
            text=True,
            timeout=120
        )

        output = result.stdout
        if not output and result.stderr:
            # Try stderr as fallback
            output = result.stderr

        if not output:
            return []

        try:
            data = json.loads(output)
            results = data.get("results", [])

            for issue in results:
                severity_map = {"HIGH": "high", "MEDIUM": "medium", "LOW": "low"}
                severity = severity_map.get(issue.get("issue_severity", "MEDIUM").upper(), "medium")

                file_path = issue.get("filename", "")
                if workspace in file_path:
                    file_path = file_path.replace(workspace, "").lstrip("/")

                vulnerabilities.append({
                    "module": "sast_scanner",
                    "title": issue.get("issue_text", "Security Issue"),
                    "description": f"{issue.get('issue_text', '')} (CWE: {issue.get('issue_cwe', {}).get('id', 'N/A')})",
                    "severity": severity,
                    "file_path": file_path,
                    "line_number": issue.get("line_number"),
                    "cve_id": f"CWE-{issue.get('issue_cwe', {}).get('id', '')}" if issue.get('issue_cwe') else None,
                })
        except json.JSONDecodeError:
            pass

    except subprocess.TimeoutExpired:
        logger.warning("Bandit timed out")
    except FileNotFoundError:
        logger.warning("bandit not installed, skipping Python SAST scan")
    except Exception as e:
        logger.error(f"Bandit scan failed: {e}")

    return vulnerabilities
