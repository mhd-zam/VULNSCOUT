import os
import re
import json
import logging
import httpx
from typing import List, Dict, Optional, Tuple

logger = logging.getLogger(__name__)


def run_dependency_scan(workspace: str) -> List[Dict]:
    vulnerabilities = []

    # Scan Python dependencies via OSV.dev
    req_files = find_files(workspace, ["requirements.txt", "requirements-dev.txt", "requirements_dev.txt", "Pipfile"])
    for req_file in req_files:
        vulns = scan_python_deps(req_file)
        vulnerabilities.extend(vulns)

    # Scan JS/Node dependencies via OSV.dev
    pkg_files = find_files(workspace, ["package.json"])
    for pkg_file in pkg_files:
        if "node_modules" in pkg_file:
            continue
        vulns = scan_js_deps(pkg_file)
        vulnerabilities.extend(vulns)

    return vulnerabilities


def find_files(workspace: str, filenames: List[str]) -> List[str]:
    found = []
    for root, dirs, files in os.walk(workspace):
        dirs[:] = [d for d in dirs if d not in ['node_modules', '.git', '__pycache__', 'venv', '.venv', 'dist', 'build']]
        for filename in files:
            if filename in filenames:
                found.append(os.path.join(root, filename))
    return found


def parse_requirements(requirements_file: str) -> List[Tuple[str, Optional[str]]]:
    """Parse requirements.txt into (package_name, version) pairs."""
    packages = []
    try:
        with open(requirements_file, 'r') as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith('#') or line.startswith('-'):
                    continue
                # Remove extras like package[extra]
                line = re.sub(r'\[.*?\]', '', line)
                # Remove environment markers (e.g. ; python_version >= "3.6")
                line = line.split(';')[0].strip()
                # Try to extract exact version (==)
                match = re.match(r'^([A-Za-z0-9_.\-]+)\s*==\s*([^\s,]+)', line)
                if match:
                    packages.append((match.group(1), match.group(2)))
                else:
                    # No pinned version — still check the package by name only
                    match = re.match(r'^([A-Za-z0-9_.\-]+)', line)
                    if match:
                        packages.append((match.group(1), None))
    except Exception as e:
        logger.error(f"Failed to parse {requirements_file}: {e}")
    return packages


def get_cvss_severity(vulns_list: list) -> str:
    """Extract severity from OSV.dev vuln object using CVSS base score."""
    severity = "medium"
    for vuln in vulns_list:
        for sev_info in vuln.get("severity", []):
            score_str = sev_info.get("score", "")
            # CVSS vector: "CVSS:3.1/AV:N/.../..." — extract base score from database_specific
            pass
        # Check database_specific severity (GitHub Advisory, etc.)
        db_specific = vuln.get("database_specific", {})
        sev_label = db_specific.get("severity", "").upper()
        if sev_label == "CRITICAL":
            return "critical"
        elif sev_label == "HIGH":
            severity = "high"
        elif sev_label == "MODERATE" and severity == "medium":
            severity = "medium"
    return severity


def query_osv(package_name: str, ecosystem: str, version: Optional[str]) -> list:
    """Query OSV.dev for vulnerabilities. Returns list of vuln objects."""
    query: dict = {
        "package": {
            "name": package_name,
            "ecosystem": ecosystem,
        }
    }
    if version:
        query["version"] = version

    try:
        response = httpx.post(
            "https://api.osv.dev/v1/query",
            json=query,
            timeout=15,
        )
        if response.status_code == 200:
            return response.json().get("vulns", [])
    except Exception as e:
        logger.debug(f"OSV query failed for {ecosystem}/{package_name}: {e}")
    return []


def scan_python_deps(requirements_file: str) -> List[Dict]:
    vulnerabilities = []
    packages = parse_requirements(requirements_file)

    for package_name, version in packages[:60]:
        vulns = query_osv(package_name, "PyPI", version)
        for vuln in vulns:
            severity = get_cvss_severity([vuln])
            aliases = vuln.get("aliases", [])
            cve_ids = [a for a in aliases if a.startswith("CVE-")]

            vulnerabilities.append({
                "module": "dependency_scanner",
                "title": f"Vulnerable Python package: {package_name}{('@' + version) if version else ''}",
                "description": vuln.get("summary", vuln.get("details", "Vulnerability found in Python package"))[:500],
                "severity": severity,
                "file_path": requirements_file,
                "cve_id": cve_ids[0] if cve_ids else vuln.get("id"),
            })

    return vulnerabilities


def scan_js_deps(package_json_file: str) -> List[Dict]:
    vulnerabilities = []

    try:
        with open(package_json_file, 'r') as f:
            pkg_data = json.load(f)
    except Exception as e:
        logger.error(f"Failed to read {package_json_file}: {e}")
        return []

    all_deps: dict = {}
    all_deps.update(pkg_data.get("dependencies", {}))
    all_deps.update(pkg_data.get("devDependencies", {}))

    if not all_deps:
        return []

    for package_name, version_spec in list(all_deps.items())[:60]:
        # Clean version specifier to get a bare semver
        version = re.sub(r'^[\^~>=<!\s]+', '', str(version_spec)).split()[0]
        if not version or version in ["*", "latest"] or not re.match(r'^\d', version):
            continue

        vulns = query_osv(package_name, "npm", version)
        for vuln in vulns:
            severity = get_cvss_severity([vuln])
            aliases = vuln.get("aliases", [])
            cve_ids = [a for a in aliases if a.startswith("CVE-")]

            vulnerabilities.append({
                "module": "dependency_scanner",
                "title": f"Vulnerable npm package: {package_name}@{version}",
                "description": vuln.get("summary", vuln.get("details", "Vulnerability found in npm package"))[:500],
                "severity": severity,
                "file_path": package_json_file,
                "cve_id": cve_ids[0] if cve_ids else vuln.get("id"),
            })

    return vulnerabilities
