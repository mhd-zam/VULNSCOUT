import os
import re
import ast
import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

# AI-generated code vulnerability patterns
AI_PATTERNS = [
    {
        "name": "eval_with_user_input",
        "title": "Use of eval() with Potential User Input",
        "description": "eval() or exec() is used which can lead to arbitrary code execution if user-controlled data is passed.",
        "severity": "critical",
        "pattern": r'\beval\s*\(|exec\s*\(',
        "languages": [".py", ".js", ".ts"],
    },
    {
        "name": "sql_string_concat",
        "title": "SQL Query Built with String Concatenation",
        "description": "SQL queries built with string concatenation are vulnerable to SQL injection attacks.",
        "severity": "critical",
        "pattern": r'(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE)\s+.*\+\s*["\']|["\'].*\+\s*(SELECT|INSERT|UPDATE|DELETE)',
        "languages": [".py", ".js", ".ts", ".java", ".php"],
        "flags": re.IGNORECASE,
    },
    {
        "name": "sql_template_literal",
        "title": "SQL Query Built with Template Literal (Injection Risk)",
        "description": "SQL query uses a template literal with variable interpolation, which is vulnerable to SQL injection if the variables are user-controlled.",
        "severity": "critical",
        "pattern": r'`\s*(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER)\s[^`]*\$\{',
        "languages": [".js", ".ts"],
        "flags": re.IGNORECASE,
    },
    {
        "name": "debug_mode_production",
        "title": "Debug Mode Enabled",
        "description": "DEBUG=True or debug mode is enabled which should never be in production as it exposes sensitive information.",
        "severity": "high",
        "pattern": r'DEBUG\s*=\s*True|debug\s*=\s*true|app\.debug\s*=\s*True',
        "languages": [".py", ".js", ".ts", ".env"],
    },
    {
        "name": "weak_crypto_password",
        "title": "Weak Cryptography for Password Hashing",
        "description": "MD5 or SHA1 are used for password hashing. These are cryptographically weak and vulnerable to brute force attacks. Use bcrypt, Argon2, or PBKDF2.",
        "severity": "critical",
        "pattern": r'hashlib\.md5\(|hashlib\.sha1\(|md5\(|sha1\(',
        "languages": [".py"],
    },
    {
        "name": "insecure_pickle",
        "title": "Insecure use of pickle",
        "description": "pickle.loads() deserializes untrusted data which can lead to arbitrary code execution.",
        "severity": "critical",
        "pattern": r'pickle\.loads?\(|cPickle\.loads?\(',
        "languages": [".py"],
    },
    {
        "name": "insecure_yaml_load",
        "title": "Insecure yaml.load()",
        "description": "yaml.load() without Loader=yaml.SafeLoader is vulnerable to arbitrary code execution. Use yaml.safe_load() instead.",
        "severity": "high",
        "pattern": r'yaml\.load\s*\([^,)]+\)',
        "languages": [".py"],
    },
    {
        "name": "cors_wildcard",
        "title": "CORS Wildcard Configuration",
        "description": "CORS is configured with wildcard (*) allowing any origin to access the API. This should be restricted to trusted domains.",
        "severity": "high",
        
        "pattern": r'allow_origins\s*=\s*\["\*"\]|origins\s*=\s*\["\*"\]|Access-Control-Allow-Origin.*\*|cors\([^)]*\*[^)]*\)',
        "languages": [".py", ".js", ".ts"],
    },
    {
        "name": "missing_auth_decorator",
        "title": "API Endpoint Without Authentication",
        "description": "Route or endpoint definition found without authentication decorator. Verify that sensitive endpoints require authentication.",
        "severity": "high",
        "pattern": r'@app\.route\(|@router\.(get|post|put|delete|patch)\(',
        "check_missing": True,
        "missing_pattern": r'@(login_required|require_auth|jwt_required|Depends\(get_current_user)',
        "languages": [".py"],
    },
    {
        "name": "unhandled_exception_exposure",
        "title": "Unhandled Exception Exposing Stack Trace",
        "description": "Exceptions may expose stack traces to users which reveals internal implementation details.",
        "severity": "medium",
        "pattern": r'except\s+Exception\s+as\s+\w+:\s*\n\s*print\(|except:\s*\n\s*print\(',
        "languages": [".py"],
    },
    {
        "name": "hardcoded_credentials",
        "title": "Hardcoded Credentials in Code",
        "description": "Password, secret key, or API key appears to be hardcoded in source code.",
        "severity": "critical",
        "pattern": r'password\s*=\s*["\'][^"\']{6,}["\']|api_key\s*=\s*["\'][^"\']{10,}["\']|secret\s*=\s*["\'][^"\']{8,}["\']',
        "languages": [".py", ".js", ".ts", ".java"],
        "flags": re.IGNORECASE,
    },
    {
        "name": "missing_input_validation",
        "title": "Missing Input Validation on API Endpoint",
        "description": "API endpoint may be processing request data without proper validation, potentially leading to injection attacks.",
        "severity": "medium",
        "pattern": r'request\.json\(\)|request\.args\.get\(|request\.form\[|req\.body\.',
        "languages": [".py", ".js", ".ts"],
    },
    {
        "name": "jwt_hardcoded_secret",
        "title": "Hardcoded JWT Secret",
        "description": "JWT token is signed with a hardcoded secret. Rotate the secret and load it from an environment variable.",
        "severity": "critical",
        "pattern": r'jwt\.(sign|verify)\s*\([^,]+,\s*["\'][^"\']{8,}["\']',
        "languages": [".js", ".ts"],
    },
    {
        "name": "xss_inner_html",
        "title": "Potential XSS via innerHTML",
        "description": "Setting innerHTML with potentially untrusted data can lead to Cross-Site Scripting (XSS).",
        "severity": "high",
        "pattern": r'\.innerHTML\s*=|\.outerHTML\s*=',
        "languages": [".js", ".ts"],
    },
    {
        "name": "nosql_injection",
        "title": "Potential NoSQL Injection",
        "description": "User input passed directly to a MongoDB/NoSQL query without sanitization.",
        "severity": "critical",
        "pattern": r'\$where\s*:|\.find\s*\(\s*req\.|\.findOne\s*\(\s*req\.',
        "languages": [".js", ".ts"],
    },
    {
        "name": "path_traversal_js",
        "title": "Potential Path Traversal",
        "description": "File path constructed from user input without sanitization, allowing directory traversal attacks.",
        "severity": "high",
        "pattern": r'path\.join\s*\([^)]*req\.|readFile\s*\([^)]*req\.',
        "languages": [".js", ".ts"],
    },
    {
        "name": "prototype_pollution",
        "title": "Potential Prototype Pollution",
        "description": "Object spread or merge with untrusted input may lead to prototype pollution.",
        "severity": "high",
        "pattern": r'Object\.assign\s*\(\s*\{\s*\}\s*,\s*req\.|merge\s*\(\s*\{\s*\}\s*,\s*req\.',
        "languages": [".js", ".ts"],
    },
    {
        "name": "sensitive_data_log",
        "title": "Sensitive Data Written to Log",
        "description": "Password or token may be written to application logs, exposing credentials.",
        "severity": "high",
        "pattern": r'console\.(log|info|warn|error)\s*\([^)]*password|console\.(log|info|warn|error)\s*\([^)]*token',
        "languages": [".js", ".ts"],
        "flags": re.IGNORECASE,
    },
    {
        "name": "insecure_cookie",
        "title": "Cookie Set Without Secure/HttpOnly Flags",
        "description": "Cookie is set without HttpOnly or Secure flags, making it accessible to JavaScript and transmittable over HTTP.",
        "severity": "medium",
        "pattern": r'res\.cookie\s*\([^)]+\)',
        "check_missing": True,
        "missing_pattern": r'httpOnly\s*:\s*true|secure\s*:\s*true',
        "languages": [".js", ".ts"],
    },
    {
        "name": "cors_all_origins",
        "title": "CORS Allows All Origins",
        "description": "CORS is configured to allow requests from any origin, which may expose sensitive APIs.",
        "severity": "high",
        "pattern": r'cors\(\)|Access-Control-Allow-Origin["\s:]+\*',
        "languages": [".js", ".ts"],
    },
    {
        "name": "weak_jwt_algorithm",
        "title": "Weak or No JWT Algorithm Specified",
        "description": "JWT signed without explicitly specifying a strong algorithm may fall back to 'none' or a weak default.",
        "severity": "high",
        "pattern": r'jwt\.sign\s*\([^)]+\)\s*(?!.*algorithm)',
        "languages": [".js", ".ts"],
    },
]


def run_ai_pattern_scan(workspace: str) -> List[Dict]:
    vulnerabilities = []

    for root, dirs, files in os.walk(workspace):
        # Skip non-source directories
        dirs[:] = [d for d in dirs if d not in [
            'node_modules', '.git', '__pycache__', 'venv', '.venv',
            'dist', 'build', '.next', 'coverage'
        ]]

        for filename in files:
            file_ext = os.path.splitext(filename)[1].lower()
            file_path = os.path.join(root, filename)

            try:
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                    lines = content.split('\n')

                rel_path = file_path.replace(workspace, "").lstrip("/")

                for pattern_def in AI_PATTERNS:
                    if file_ext not in pattern_def.get("languages", []):
                        continue

                    flags = pattern_def.get("flags", 0)
                    pattern = re.compile(pattern_def["pattern"], flags)

                    for i, line in enumerate(lines, 1):
                        if pattern.search(line):
                            # Additional check for "check_missing" patterns
                            if pattern_def.get("check_missing"):
                                # Check if auth decorator is present in surrounding lines
                                start = max(0, i - 5)
                                end = min(len(lines), i + 1)
                                context = '\n'.join(lines[start:end])
                                missing_pattern = pattern_def.get("missing_pattern", "")
                                if re.search(missing_pattern, context):
                                    continue  # Auth decorator found, skip

                            vulnerabilities.append({
                                "module": "ai_pattern_scanner",
                                "title": pattern_def["title"],
                                "description": pattern_def["description"],
                                "severity": pattern_def["severity"],
                                "file_path": rel_path,
                                "line_number": i,
                            })
                            break  # Only report once per file per pattern

            except Exception as e:
                logger.debug(f"Error scanning {file_path}: {e}")

    return vulnerabilities
