import os
import json
import subprocess
import logging
from typing import List, Dict

logger = logging.getLogger(__name__)


def run_secret_scan(workspace: str) -> List[Dict]:
    vulnerabilities = []

    try:
        result = subprocess.run(
            [
                "detect-secrets", "scan",
                "--all-files",
                workspace
            ],
            capture_output=True,
            text=True,
            timeout=60,
            cwd=workspace
        )

        output = result.stdout or result.stderr
        if not output:
            return []

        try:
            data = json.loads(output)
            results = data.get("results", {})

            for file_path, secrets in results.items():
                # Make path relative
                rel_path = file_path
                if workspace in file_path:
                    rel_path = file_path.replace(workspace, "").lstrip("/")

                for secret in secrets:
                    secret_type = secret.get("type", "Unknown Secret")
                    line_num = secret.get("line_number")

                    vulnerabilities.append({
                        "module": "secret_scanner",
                        "title": f"Hardcoded Secret: {secret_type}",
                        "description": f"A {secret_type} was found hardcoded in the source code. Hardcoded credentials can be exploited if the code is exposed.",
                        "severity": "critical",
                        "file_path": rel_path,
                        "line_number": line_num,
                    })
        except json.JSONDecodeError as e:
            logger.debug(f"detect-secrets output parse error: {e}")

    except subprocess.TimeoutExpired:
        logger.warning("detect-secrets timed out")
    except FileNotFoundError:
        logger.warning("detect-secrets not installed, skipping secret scan")
    except Exception as e:
        logger.error(f"Secret scan failed: {e}")

    return vulnerabilities
