import ssl
import socket
import logging
import httpx
from typing import List, Dict
from datetime import datetime
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

SECURITY_HEADERS = {
    "Content-Security-Policy": {
        "severity": "high",
        "description": "CSP prevents cross-site scripting (XSS) and data injection attacks by controlling which resources the browser is allowed to load.",
        "recommendation": "Add Content-Security-Policy header with restrictive directives."
    },
    "Strict-Transport-Security": {
        "severity": "high",
        "description": "HSTS forces browsers to use HTTPS, preventing protocol downgrade attacks and cookie hijacking.",
        "recommendation": "Add Strict-Transport-Security: max-age=31536000; includeSubDomains; preload"
    },
    "X-Frame-Options": {
        "severity": "medium",
        "description": "Missing X-Frame-Options header makes this site vulnerable to clickjacking attacks.",
        "recommendation": "Add X-Frame-Options: DENY or SAMEORIGIN"
    },
    "X-Content-Type-Options": {
        "severity": "medium",
        "description": "Without this header, browsers may MIME-sniff responses, leading to security vulnerabilities.",
        "recommendation": "Add X-Content-Type-Options: nosniff"
    },
    "Referrer-Policy": {
        "severity": "low",
        "description": "Missing Referrer-Policy may leak sensitive URL information to third parties.",
        "recommendation": "Add Referrer-Policy: strict-origin-when-cross-origin"
    },
    "Permissions-Policy": {
        "severity": "low",
        "description": "Missing Permissions-Policy means browser features are not explicitly controlled.",
        "recommendation": "Add Permissions-Policy to restrict access to browser features like camera, microphone, etc."
    },
    "X-XSS-Protection": {
        "severity": "low",
        "description": "Missing XSS protection header (legacy, but still useful for older browsers).",
        "recommendation": "Add X-XSS-Protection: 1; mode=block"
    }
}


def run_headers_scan(target_url: str) -> List[Dict]:
    vulnerabilities = []

    # Ensure URL has scheme
    if not target_url.startswith(("http://", "https://")):
        target_url = f"https://{target_url}"

    try:
        # Fetch headers
        headers = fetch_headers(target_url)

        # Check security headers
        header_issues = check_security_headers(headers, target_url)
        vulnerabilities.extend(header_issues)

        # Check SSL
        ssl_issues = check_ssl(target_url)
        vulnerabilities.extend(ssl_issues)

        # Check for open redirects
        redirect_issues = check_open_redirects(target_url)
        vulnerabilities.extend(redirect_issues)

        # Check for information disclosure
        info_issues = check_information_disclosure(headers, target_url)
        vulnerabilities.extend(info_issues)

    except Exception as e:
        logger.error(f"Headers scan failed for {target_url}: {e}")
        vulnerabilities.append({
            "module": "headers_scanner",
            "title": "Failed to connect to target",
            "description": f"Could not connect to {target_url}: {str(e)}",
            "severity": "info",
            "file_path": target_url,
        })

    return vulnerabilities


def fetch_headers(url: str) -> dict:
    with httpx.Client(follow_redirects=True, timeout=15, verify=False) as client:
        response = client.get(url)
        return dict(response.headers)


def check_security_headers(headers: dict, url: str) -> List[Dict]:
    vulnerabilities = []

    # Normalize header names to lowercase
    headers_lower = {k.lower(): v for k, v in headers.items()}

    for header_name, header_info in SECURITY_HEADERS.items():
        if header_name.lower() not in headers_lower:
            vulnerabilities.append({
                "module": "headers_scanner",
                "title": f"Missing Security Header: {header_name}",
                "description": header_info["description"],
                "severity": header_info["severity"],
                "file_path": url,
                "line_number": None,
            })

    # Check CORS wildcard
    cors_header = headers_lower.get("access-control-allow-origin", "")
    if cors_header == "*":
        vulnerabilities.append({
            "module": "headers_scanner",
            "title": "CORS Wildcard Origin",
            "description": "The Access-Control-Allow-Origin header is set to '*', allowing any origin to make cross-origin requests. This can expose sensitive data.",
            "severity": "high",
            "file_path": url,
        })

    return vulnerabilities


def check_ssl(url: str) -> List[Dict]:
    vulnerabilities = []
    parsed = urlparse(url)
    hostname = parsed.hostname

    if not hostname:
        return []

    # Check if HTTPS
    if parsed.scheme != "https":
        vulnerabilities.append({
            "module": "headers_scanner",
            "title": "Site Not Using HTTPS",
            "description": "The target site is not using HTTPS, meaning all traffic is transmitted in plaintext and vulnerable to interception.",
            "severity": "critical",
            "file_path": url,
        })
        return vulnerabilities

    try:
        context = ssl.create_default_context()
        with socket.create_connection((hostname, 443), timeout=10) as sock:
            with context.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()

                # Check expiry
                expire_str = cert.get("notAfter", "")
                if expire_str:
                    expire_date = datetime.strptime(expire_str, "%b %d %H:%M:%S %Y %Z")
                    days_until_expiry = (expire_date - datetime.utcnow()).days

                    if days_until_expiry < 0:
                        vulnerabilities.append({
                            "module": "headers_scanner",
                            "title": "SSL Certificate Expired",
                            "description": f"The SSL certificate expired {abs(days_until_expiry)} days ago.",
                            "severity": "critical",
                            "file_path": url,
                        })
                    elif days_until_expiry < 30:
                        vulnerabilities.append({
                            "module": "headers_scanner",
                            "title": "SSL Certificate Expiring Soon",
                            "description": f"The SSL certificate will expire in {days_until_expiry} days. Renew it before it expires.",
                            "severity": "high",
                            "file_path": url,
                        })
                    elif days_until_expiry < 90:
                        vulnerabilities.append({
                            "module": "headers_scanner",
                            "title": "SSL Certificate Renewal Recommended",
                            "description": f"The SSL certificate expires in {days_until_expiry} days. Consider renewing soon.",
                            "severity": "low",
                            "file_path": url,
                        })

    except ssl.SSLError as e:
        vulnerabilities.append({
            "module": "headers_scanner",
            "title": "SSL Certificate Error",
            "description": f"SSL certificate error: {str(e)}. This may indicate a misconfigured or invalid certificate.",
            "severity": "critical",
            "file_path": url,
        })
    except Exception as e:
        logger.debug(f"SSL check error for {hostname}: {e}")

    return vulnerabilities


def check_open_redirects(url: str) -> List[Dict]:
    vulnerabilities = []

    # Test common open redirect parameters
    redirect_params = ["redirect", "url", "next", "return", "returnUrl", "redirect_uri", "goto"]
    evil_url = "https://evil.example.com"

    parsed = urlparse(url)
    base_url = f"{parsed.scheme}://{parsed.netloc}"

    for param in redirect_params[:3]:  # Limit tests
        test_url = f"{base_url}?{param}={evil_url}"
        try:
            with httpx.Client(follow_redirects=False, timeout=5, verify=False) as client:
                response = client.get(test_url)

                if response.status_code in [301, 302, 303, 307, 308]:
                    location = response.headers.get("location", "")
                    if evil_url in location:
                        vulnerabilities.append({
                            "module": "headers_scanner",
                            "title": "Open Redirect Vulnerability",
                            "description": f"The '{param}' parameter can be used to redirect users to arbitrary external URLs. This can be used in phishing attacks.",
                            "severity": "medium",
                            "file_path": test_url,
                        })
                        break
        except Exception:
            pass

    return vulnerabilities


def check_information_disclosure(headers: dict, url: str) -> List[Dict]:
    vulnerabilities = []
    headers_lower = {k.lower(): v for k, v in headers.items()}

    # Check for server version disclosure
    server = headers_lower.get("server", "")
    if server and any(c.isdigit() for c in server):
        vulnerabilities.append({
            "module": "headers_scanner",
            "title": "Server Version Disclosure",
            "description": f"The Server header reveals software version information: '{server}'. This can help attackers identify vulnerable versions.",
            "severity": "low",
            "file_path": url,
        })

    # Check for X-Powered-By
    powered_by = headers_lower.get("x-powered-by", "")
    if powered_by:
        vulnerabilities.append({
            "module": "headers_scanner",
            "title": "Technology Disclosure via X-Powered-By",
            "description": f"The X-Powered-By header reveals backend technology: '{powered_by}'. Remove this header to reduce attack surface.",
            "severity": "info",
            "file_path": url,
        })

    return vulnerabilities
