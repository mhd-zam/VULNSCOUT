"""
Domain Intelligence Scanner — comprehensive website security & reputation analysis.

Complements headers_scanner.py by adding:
  • Technology fingerprinting (CMS, frameworks, server software)
  • JavaScript library detection + CVE lookup via OSV.dev
  • Cookie security audit
  • DNS security (SPF, DMARC, DNSSEC)
  • Port exposure scanning
  • Content security (mixed content, CSRF, forms)
  • Spam / phishing indicator analysis
  • Third-party script inventory + SRI check
  • robots.txt sensitive path disclosure
  • Deep SSL analysis (protocol version, cipher strength)
"""

import ssl
import socket
import re
import logging
import subprocess
from datetime import datetime, timezone
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed

import httpx

logger = logging.getLogger(__name__)

# ── JS library patterns ──────────────────────────────────────────────
JS_LIBS = {
    "jquery":     [r"jquery[/.-](\d+\.\d+\.\d+)", r"jquery\.min\.js\?v=(\d+\.\d+\.\d+)"],
    "bootstrap":  [r"bootstrap[/.-](\d+\.\d+\.\d+)"],
    "angular":    [r"angular(?:\.min)?\.js[/.-]?(\d+\.\d+\.\d+)?", r"angular[/@](\d+\.\d+\.\d+)"],
    "react":      [r"react(?:\.production)?[/.-](\d+\.\d+\.\d+)"],
    "vue":        [r"vue[/.-](\d+\.\d+\.\d+)"],
    "lodash":     [r"lodash[/.-](\d+\.\d+\.\d+)"],
    "moment":     [r"moment(?:\.min)?[/.-](\d+\.\d+\.\d+)"],
    "axios":      [r"axios[/.-](\d+\.\d+\.\d+)"],
    "underscore": [r"underscore[/.-](\d+\.\d+\.\d+)"],
    "d3":         [r"d3(?:\.min)?\.js[/.-]?v?(\d+\.\d+\.\d+)?", r"d3[/@](\d+\.\d+\.\d+)"],
    "handlebars": [r"handlebars[/.-](\d+\.\d+\.\d+)"],
    "backbone":   [r"backbone[/.-](\d+\.\d+\.\d+)"],
    "ember":      [r"ember[/.-](\d+\.\d+\.\d+)"],
    "dompurify":  [r"purify[/.-](\d+\.\d+\.\d+)"],
    "socket.io":  [r"socket\.io[/.-](\d+\.\d+\.\d+)"],
}

# ── Technology fingerprints ───────────────────────────────────────────
TECH_FINGERPRINTS = {
    "WordPress":   {"gen": r"WordPress\s*([\d.]*)", "html": ["/wp-content/", "/wp-includes/", "wp-json"]},
    "Drupal":      {"gen": r"Drupal\s*([\d.]*)",    "html": ["/sites/default/", "drupal.js"]},
    "Joomla":      {"gen": r"Joomla!\s*([\d.]*)",   "html": ["/media/jui/", "/components/com_"]},
    "Shopify":     {"html": ["cdn.shopify.com", "Shopify.theme"], "hdr": {"x-shopid": True}},
    "Wix":         {"gen": r"Wix\.com",             "html": ["static.wixstatic.com"]},
    "Squarespace": {"gen": r"Squarespace",          "html": ["squarespace-cdn"]},
    "Next.js":     {"html": ["__NEXT_DATA__", "_next/static"], "hdr": {"x-powered-by": "Next.js"}},
    "Nuxt.js":     {"html": ["__NUXT__", "_nuxt/"]},
    "React":       {"html": ["data-reactroot", "_reactListening"]},
    "Vue.js":      {"html": ["data-v-", "__vue__"]},
    "Angular":     {"html": ["ng-version", "ng-app"]},
    "Laravel":     {"html": ["laravel_session", "csrf-token"], "hdr": {"x-powered-by": "Laravel"}},
    "Django":      {"html": ["csrfmiddlewaretoken"]},
    "Express.js":  {"hdr": {"x-powered-by": "Express"}},
    "Cloudflare":  {"hdr": {"cf-ray": True, "server": "cloudflare"}},
    "Nginx":       {"server": r"nginx[/ ]*([\d.]*)"},
    "Apache":      {"server": r"Apache[/ ]*([\d.]*)"},
    "IIS":         {"server": r"Microsoft-IIS[/ ]*([\d.]*)"},
}

# ── Spam / phishing signals ───────────────────────────────────────────
SUSPICIOUS_TLDS = {".tk", ".ml", ".ga", ".cf", ".gq", ".buzz", ".xyz", ".top", ".icu", ".club", ".work"}
PHISHING_KEYWORDS = [
    "verify your account", "confirm your identity", "suspended", "unusual activity",
    "click here immediately", "act now", "your account has been", "limited time",
    "won a prize", "congratulations", "free gift", "winner",
]
CRYPTO_MINER_PATTERNS = ["coinhive", "cryptoloot", "coin-hive", "miner.start", "deepminer", "webminepool"]

# ── Dangerous ports ───────────────────────────────────────────────────
SCAN_PORTS = {
    21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS",
    110: "POP3", 143: "IMAP", 445: "SMB", 3306: "MySQL", 3389: "RDP",
    5432: "PostgreSQL", 6379: "Redis", 8080: "HTTP-Alt", 8443: "HTTPS-Alt",
    9200: "Elasticsearch", 27017: "MongoDB",
}
DANGEROUS_PORTS = {23, 445, 3306, 3389, 5432, 6379, 9200, 27017}


# ═══════════════════════════════════════════════════════════════════════
#  MAIN ENTRY POINT
# ═══════════════════════════════════════════════════════════════════════

def run_domain_intel_scan(target_url: str) -> list[dict]:
    """Run comprehensive domain intelligence scan. Returns list of vuln dicts."""

    if not target_url.startswith(("http://", "https://")):
        target_url = f"https://{target_url}"

    parsed = urlparse(target_url)
    domain = parsed.hostname or parsed.netloc

    vulns: list[dict] = []
    html = ""
    response = None
    headers: dict = {}

    # 1. Fetch the page
    try:
        with httpx.Client(follow_redirects=True, verify=False, timeout=20) as client:
            response = client.get(target_url)
            html = response.text
            headers = {k.lower(): v for k, v in response.headers.items()}
    except Exception as exc:
        vulns.append(_vuln("Website Unreachable",
                           f"Could not connect to {target_url}: {str(exc)[:250]}",
                           "high", target_url))
        return vulns

    # 2. Run every sub-scanner in parallel
    scanners = {
        "tech":       (scan_technology_stack, (target_url, html, headers)),
        "js_libs":    (scan_js_libraries,     (html, target_url)),
        "cookies":    (scan_cookie_security,  (response,)),
        "dns":        (scan_dns_security,     (domain,)),
        "ports":      (scan_port_exposure,    (domain,)),
        "content":    (scan_content_security, (html, target_url, response)),
        "spam":       (scan_spam_indicators,  (html, headers, domain, target_url)),
        "3rd_party":  (scan_third_party_scripts, (html, target_url)),
        "robots":     (scan_robots_sitemap,   (target_url,)),
        "ssl_deep":   (scan_ssl_deep,         (domain,)),
    }

    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(fn, *args): name for name, (fn, args) in scanners.items()}
        for future in as_completed(futures, timeout=60):
            name = futures[future]
            try:
                vulns.extend(future.result(timeout=30))
            except Exception as exc:
                logger.warning(f"domain_intel/{name} failed: {exc}")

    return vulns


# ═══════════════════════════════════════════════════════════════════════
#  SUB-SCANNERS
# ═══════════════════════════════════════════════════════════════════════

# ── 1. Technology stack ───────────────────────────────────────────────

def scan_technology_stack(url: str, html: str, headers: dict) -> list[dict]:
    vulns = []
    detected = []
    html_lower = html.lower()

    for name, fp in TECH_FINGERPRINTS.items():
        found, version = False, None

        # meta generator
        if "gen" in fp:
            gen = re.search(r'<meta[^>]*name=["\']generator["\'][^>]*content=["\']([^"\']+)', html, re.I)
            if gen:
                m = re.search(fp["gen"], gen.group(1), re.I)
                if m:
                    found = True
                    version = m.group(1) if m.lastindex else None

        # HTML patterns
        if not found and "html" in fp:
            if any(p.lower() in html_lower for p in fp["html"]):
                found = True

        # Response headers
        if not found and "hdr" in fp:
            for hk, hv in fp["hdr"].items():
                actual = headers.get(hk, "")
                if hv is True and actual:
                    found = True
                    break
                if isinstance(hv, str) and hv.lower() in actual.lower():
                    found = True
                    break

        # Server header regex
        if not found and "server" in fp:
            server_val = headers.get("server", "")
            m = re.search(fp["server"], server_val, re.I)
            if m:
                found = True
                version = m.group(1) if m.lastindex else None

        if found:
            detected.append({"name": name, "version": version})

    if detected:
        tech_str = ", ".join(t["name"] + (f" {t['version']}" if t["version"] else "") for t in detected)
        vulns.append(_vuln(
            "Technology Stack Detected",
            f"Detected: {tech_str}. Attackers use exact version information to target known CVEs for these platforms.",
            "info", url))

        # Flag outdated WordPress
        for t in detected:
            if t["name"] == "WordPress" and t["version"]:
                try:
                    parts = t["version"].split(".")
                    major = int(parts[0])
                    if major < 6:
                        vulns.append(_vuln(
                            f"Outdated WordPress ({t['version']})",
                            f"WordPress {t['version']} is outdated and likely contains known security vulnerabilities. Upgrade to the latest version immediately.",
                            "high", url))
                except (ValueError, IndexError):
                    pass

    return vulns


# ── 2. JavaScript library CVE check ──────────────────────────────────

def scan_js_libraries(html: str, base_url: str) -> list[dict]:
    vulns = []
    detected: dict[str, str] = {}

    script_srcs = re.findall(r'<script[^>]*src=["\']([^"\']+)["\']', html, re.I)
    all_text = html + " " + " ".join(script_srcs)

    for lib, patterns in JS_LIBS.items():
        for pat in patterns:
            m = re.search(pat, all_text, re.I)
            if m and m.lastindex:
                detected[lib] = m.group(1)
                break

    # Lookup CVEs via OSV.dev
    for lib, ver in detected.items():
        try:
            cves = _osv_check_js(lib, ver)
            for cve in cves:
                vulns.append(_vuln(
                    f"Vulnerable JS: {lib}@{ver} ({cve['id']})",
                    cve.get("summary", f"{lib} {ver} has known vulnerabilities.")[:400],
                    cve.get("severity", "medium"), base_url, cve_id=cve["id"]))
        except Exception:
            pass

    if detected:
        libs_str = ", ".join(f"{k}@{v}" for k, v in detected.items())
        vulns.append(_vuln(
            "Frontend JS Libraries Detected",
            f"Found: {libs_str}. Keep all client-side libraries updated to prevent XSS and RCE.",
            "info", base_url))

    return vulns


def _osv_check_js(lib: str, version: str) -> list[dict]:
    results = []
    resp = httpx.post(
        "https://api.osv.dev/v1/query",
        json={"package": {"name": lib, "ecosystem": "npm"}, "version": version},
        timeout=10,
    )
    if resp.status_code != 200:
        return results
    for v in resp.json().get("vulns", [])[:5]:
        sev = "medium"
        db_sev = (v.get("database_specific") or {}).get("severity", "")
        if db_sev.lower() in ("critical", "high", "medium", "low"):
            sev = db_sev.lower()
        vid = (v.get("aliases") or [v.get("id", "")])[0] if v.get("aliases") else v.get("id", "")
        results.append({"id": vid, "summary": v.get("summary", ""), "severity": sev})
    return results


# ── 3. Cookie security ───────────────────────────────────────────────

def scan_cookie_security(response: httpx.Response) -> list[dict]:
    vulns = []
    if not response:
        return vulns

    cookies = [v for k, v in response.headers.multi_items() if k.lower() == "set-cookie"]
    for raw in cookies:
        name = raw.split("=", 1)[0].strip()
        lower = raw.lower()
        is_session = any(kw in name.lower() for kw in ("session", "sid", "token", "auth", "jwt", "login", "connect"))

        if not is_session:
            continue

        url = str(response.url)
        if "secure" not in lower:
            vulns.append(_vuln(
                f"Cookie '{name}' Missing Secure Flag",
                f"Session cookie '{name}' can be sent over plain HTTP, allowing interception via MITM attacks.",
                "high", url))
        if "httponly" not in lower:
            vulns.append(_vuln(
                f"Cookie '{name}' Missing HttpOnly Flag",
                f"Session cookie '{name}' is accessible to JavaScript, increasing XSS impact.",
                "high", url))
        if "samesite" not in lower:
            vulns.append(_vuln(
                f"Cookie '{name}' Missing SameSite Flag",
                f"Session cookie '{name}' lacks SameSite attribute, enabling CSRF attacks.",
                "medium", url))
    return vulns


# ── 4. DNS security ──────────────────────────────────────────────────

def scan_dns_security(domain: str) -> list[dict]:
    vulns = []

    # SPF
    spf_txt = _dig_txt(domain)
    spf_found = "v=spf1" in spf_txt

    if not spf_found:
        vulns.append(_vuln("Missing SPF Record",
            "No SPF record found. Anyone can send email appearing to come from this domain, enabling phishing and spam campaigns impersonating the organization.",
            "medium", domain))
    elif "+all" in spf_txt:
        vulns.append(_vuln("Weak SPF Record (+all)",
            "SPF uses '+all', allowing any server to send email for this domain. Email spoofing is trivially possible.",
            "high", domain))
    elif "~all" in spf_txt:
        vulns.append(_vuln("Permissive SPF Record (~all)",
            "SPF uses '~all' (softfail) instead of '-all'. Unauthorized emails are flagged but may still be delivered.",
            "low", domain))

    # DMARC
    dmarc_txt = _dig_txt(f"_dmarc.{domain}")
    if "v=DMARC1" not in dmarc_txt:
        vulns.append(_vuln("Missing DMARC Record",
            "No DMARC record found. DMARC prevents email spoofing by telling receiving servers how to handle unauthenticated mail.",
            "medium", domain))
    elif "p=none" in dmarc_txt:
        vulns.append(_vuln("DMARC Policy Set to None",
            "DMARC exists but policy is 'none' — no enforcement occurs. Set to 'quarantine' or 'reject' for actual protection.",
            "medium", domain))

    # DNSSEC
    dnssec_out = _run_cmd(["dig", "+dnssec", "+short", domain])
    if "RRSIG" not in dnssec_out:
        vulns.append(_vuln("DNSSEC Not Enabled",
            "DNSSEC is not configured. DNS responses can be spoofed via cache poisoning, redirecting users to malicious servers.",
            "low", domain))

    return vulns


# ── 5. Port exposure ─────────────────────────────────────────────────

def scan_port_exposure(domain: str) -> list[dict]:
    vulns = []
    try:
        ip = socket.gethostbyname(domain)
    except socket.gaierror:
        return vulns

    open_ports = []

    def _check(port: int):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.settimeout(1.5)
            if s.connect_ex((ip, port)) == 0:
                return port
        except Exception:
            pass
        finally:
            try:
                s.close()
            except Exception:
                pass
        return None

    with ThreadPoolExecutor(max_workers=16) as pool:
        futs = {pool.submit(_check, p): p for p in SCAN_PORTS}
        for f in as_completed(futs, timeout=20):
            try:
                r = f.result(timeout=3)
                if r is not None:
                    open_ports.append(r)
            except Exception:
                pass

    for port in open_ports:
        svc = SCAN_PORTS.get(port, "Unknown")
        if port in DANGEROUS_PORTS:
            vulns.append(_vuln(
                f"Dangerous Port Exposed: {port}/{svc}",
                f"Port {port} ({svc}) is publicly accessible. Database and administration ports must never be internet-facing — attackers can brute-force credentials or exploit known service vulnerabilities.",
                "critical" if port in (6379, 27017, 9200) else "high", domain))
        elif port not in (80, 443):
            vulns.append(_vuln(
                f"Non-Standard Port Open: {port}/{svc}",
                f"Port {port} ({svc}) is open. Unnecessary open ports increase the attack surface.",
                "info", domain))

    if open_ports:
        ps = ", ".join(f"{p}/{SCAN_PORTS.get(p, '?')}" for p in sorted(open_ports))
        vulns.append(_vuln("Open Ports Summary",
                           f"Open ports: {ps}. Only 80/HTTP and 443/HTTPS should be publicly accessible.",
                           "info", domain))
    return vulns


# ── 6. Content security ──────────────────────────────────────────────

def scan_content_security(html: str, url: str, response: httpx.Response) -> list[dict]:
    vulns = []

    # Mixed content
    if url.startswith("https://"):
        http_res = re.findall(r'(?:src|href|action)=["\']http://[^"\']+["\']', html, re.I)
        if http_res:
            vulns.append(_vuln(
                f"Mixed Content ({len(http_res)} resources)",
                f"{len(http_res)} insecure HTTP resource(s) on an HTTPS page. These can be intercepted, undermining HTTPS security.",
                "medium", url))

    # POST forms without CSRF token
    forms = re.findall(r"<form[^>]*>(.*?)</form>", html, re.DOTALL | re.I)
    no_csrf = 0
    for form in forms:
        if "post" in form.lower() and not any(t in form.lower() for t in ("csrf", "_token", "authenticity_token", "nonce", "__requestverificationtoken")):
            no_csrf += 1
    if no_csrf:
        vulns.append(_vuln(
            f"Forms Without CSRF Protection ({no_csrf})",
            f"{no_csrf} POST form(s) lack visible CSRF tokens. Attackers can trick authenticated users into submitting malicious requests.",
            "medium", url))

    # Forms posting to HTTP
    if url.startswith("https://") and re.search(r'<form[^>]*action=["\']http://', html, re.I):
        vulns.append(_vuln("Form Submitting to Insecure HTTP",
            "One or more forms submit data over unencrypted HTTP. Credentials and personal data can be intercepted.",
            "high", url))

    # Password autocomplete
    pw_fields = re.findall(r'<input[^>]*type=["\']password["\'][^>]*>', html, re.I)
    for fld in pw_fields:
        if 'autocomplete="off"' not in fld.lower() and "autocomplete='off'" not in fld.lower():
            vulns.append(_vuln("Password Autocomplete Enabled",
                "A password field does not disable autocomplete. Browsers on shared machines may cache credentials.",
                "low", url))
            break

    # Hidden iframes
    hidden_iframes = re.findall(
        r'<iframe[^>]*(?:display\s*:\s*none|visibility\s*:\s*hidden|width\s*=\s*["\']0|height\s*=\s*["\']0)',
        html, re.I)
    if hidden_iframes:
        vulns.append(_vuln(
            f"Hidden Iframes ({len(hidden_iframes)})",
            "Hidden iframes are commonly used in clickjacking, malware distribution, and tracking. Strong indicator of potentially malicious content.",
            "high", url))

    # Inline event handlers
    handlers = re.findall(r"\bon\w+\s*=\s*[\"']", html)
    if len(handlers) > 15:
        vulns.append(_vuln(
            f"Excessive Inline Event Handlers ({len(handlers)})",
            "Many inline JS handlers increase XSS surface and indicate poor Content-Security-Policy readiness.",
            "low", url))

    return vulns


# ── 7. Spam & phishing indicators ────────────────────────────────────

def scan_spam_indicators(html: str, headers: dict, domain: str, url: str) -> list[dict]:
    vulns = []
    flags: list[str] = []
    html_lower = html.lower()

    # Suspicious TLD
    tld = "." + domain.rsplit(".", 1)[-1] if "." in domain else ""
    if tld in SUSPICIOUS_TLDS:
        flags.append(f"Suspicious TLD ({tld})")
        vulns.append(_vuln(f"Suspicious Domain TLD: {tld}",
            f"The '{tld}' TLD is frequently used for spam, phishing, and disposable domains.",
            "medium", url))

    # Phishing keywords
    hits = [kw for kw in PHISHING_KEYWORDS if kw in html_lower]
    if len(hits) >= 3:
        flags.append(f"Phishing keywords ({len(hits)})")
        vulns.append(_vuln(f"Phishing Content Indicators ({len(hits)} matches)",
            f"Phrases commonly found in phishing pages: {', '.join(hits[:5])}.",
            "high", url))

    # Crypto miners
    miners = [p for p in CRYPTO_MINER_PATTERNS if p in html_lower]
    if miners:
        flags.append("Crypto miner scripts")
        vulns.append(_vuln("Cryptocurrency Mining Script Detected",
            f"Found mining code ({', '.join(miners)}). This abuses visitors' CPU without consent.",
            "critical", url))

    # Obfuscated JS
    obf_patterns = [
        (r"eval\s*\(\s*(?:unescape|atob|String\.fromCharCode)", "eval+encoding"),
        (r"document\.write\s*\(\s*(?:unescape|atob)", "document.write+encoding"),
        (r"\\x[0-9a-f]{2}(?:\\x[0-9a-f]{2}){20,}", "hex-encoded blob"),
        (r"String\.fromCharCode\s*\([^)]{100,}\)", "long fromCharCode"),
    ]
    obf_hits = [desc for pat, desc in obf_patterns if re.search(pat, html, re.I)]
    if obf_hits:
        flags.append("Obfuscated JS")
        vulns.append(_vuln(f"Obfuscated JavaScript ({len(obf_hits)} patterns)",
            f"Techniques found: {', '.join(obf_hits)}. Obfuscation commonly hides malware, keyloggers, or redirect chains.",
            "high", url))

    # Suspicious redirects
    meta_refresh = re.findall(r'<meta[^>]*http-equiv=["\']refresh["\'][^>]*content=["\'](\d+)', html, re.I)
    js_redir = len(re.findall(r"(?:window\.location|location\.href|location\.replace)\s*=", html, re.I))
    if (meta_refresh and int(meta_refresh[0]) <= 2) or js_redir > 2:
        flags.append("Suspicious redirects")
        vulns.append(_vuln("Suspicious Redirect Behavior",
            "Immediate meta-refresh or multiple JS redirects detected — common in phishing redirect chains.",
            "medium", url))

    # External favicon (brand impersonation)
    favicons = re.findall(r'<link[^>]*rel=["\'](?:shortcut )?icon["\'][^>]*href=["\']([^"\']+)', html, re.I)
    for fav in favicons:
        if fav.startswith("http") and domain not in fav:
            flags.append("External favicon")
            vulns.append(_vuln("External Favicon (Brand Impersonation Risk)",
                f"Favicon loaded from external domain: {fav[:120]}. May indicate an attempt to impersonate another brand.",
                "medium", url))
            break

    # Minimal content + login form
    body_text = re.sub(r"<[^>]+>", " ", html)
    word_count = len(body_text.split())
    has_login = bool(re.search(r'<input[^>]*type=["\']password["\']', html, re.I))
    if word_count < 50 and has_login:
        flags.append("Minimal content with login form")
        vulns.append(_vuln("Suspicious: Minimal Content + Login Form",
            "Very little text but a password field is present — a pattern commonly seen in credential-harvesting phishing pages.",
            "high", url))

    # Aggregate risk summary
    if len(flags) >= 3:
        vulns.append(_vuln(f"HIGH Spam/Phishing Risk ({len(flags)} indicators)",
            f"Indicators: {'; '.join(flags)}. This site shows strong signs of being malicious. Exercise extreme caution.",
            "critical", url))
    elif flags:
        vulns.append(_vuln(f"Moderate Spam/Phishing Risk ({len(flags)} indicator{'s' if len(flags)>1 else ''})",
            f"Indicators: {'; '.join(flags)}. Verify the legitimacy of this website before trusting it.",
            "medium", url))

    return vulns


# ── 8. Third-party scripts + SRI ─────────────────────────────────────

def scan_third_party_scripts(html: str, base_url: str) -> list[dict]:
    vulns = []
    own_domain = (urlparse(base_url).hostname or "").lower()

    tags = re.findall(r"<script[^>]*src=[\"']([^\"']+)[\"'][^>]*>", html, re.I)
    external = []
    for src in tags:
        src_full = src if src.startswith("http") else ("https:" + src if src.startswith("//") else None)
        if src_full:
            sd = (urlparse(src_full).hostname or "").lower()
            if own_domain and own_domain not in sd:
                external.append({"url": src_full, "domain": sd})

    # Malicious script sources
    bad_domains = {"coinhive.com", "crypto-loot.com", "mineralt.com"}
    for sc in external:
        if sc["domain"] in bad_domains:
            vulns.append(_vuln(f"Malicious Script: {sc['domain']}",
                f"Loading JS from known-malicious domain: {sc['url'][:200]}.",
                "critical", base_url))

    # CDN scripts missing SRI
    full_tags = re.findall(r"<script[^>]*src=[\"'][^\"']+[\"'][^>]*>", html, re.I)
    cdn_no_sri = 0
    for tag in full_tags:
        tag_l = tag.lower()
        if any(cdn in tag_l for cdn in ("cdnjs", "cdn.", "jsdelivr", "unpkg", "cloudflare")) and "integrity=" not in tag_l:
            cdn_no_sri += 1

    if cdn_no_sri:
        vulns.append(_vuln(f"CDN Scripts Missing SRI ({cdn_no_sri})",
            f"{cdn_no_sri} CDN script(s) lack Subresource Integrity hashes. If the CDN is compromised, attackers can inject code undetected.",
            "medium", base_url))

    if len(external) > 12:
        vulns.append(_vuln(f"Excessive Third-Party Scripts ({len(external)})",
            f"Page loads {len(external)} external scripts. Each is a trust boundary and potential supply-chain attack vector.",
            "low", base_url))

    return vulns


# ── 9. robots.txt analysis ───────────────────────────────────────────

def scan_robots_sitemap(base_url: str) -> list[dict]:
    vulns = []
    parsed = urlparse(base_url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"

    try:
        resp = httpx.get(robots_url, follow_redirects=True, verify=False, timeout=10)
        if resp.status_code != 200:
            return vulns
    except Exception:
        return vulns

    sensitive = ["/admin", "/wp-admin", "/phpmyadmin", "/api/", "/backup",
                 "/config", "/database", "/db/", "/debug", "/env",
                 "/server-status", "/server-info", "/.git", "/.env",
                 "/secret", "/private", "/internal"]

    exposed = []
    for line in resp.text.splitlines():
        stripped = line.strip().lower()
        if stripped.startswith("disallow:"):
            path = line.split(":", 1)[1].strip()
            if any(sp in path.lower() for sp in sensitive):
                exposed.append(path)

    if exposed:
        vulns.append(_vuln(
            f"Sensitive Paths in robots.txt ({len(exposed)})",
            f"robots.txt reveals: {', '.join(exposed[:10])}. While Disallow prevents indexing, it serves as a roadmap for attackers to find admin panels, configs, and internal endpoints.",
            "medium", robots_url))

    return vulns


# ── 10. Deep SSL (protocol + cipher) ─────────────────────────────────

def scan_ssl_deep(domain: str) -> list[dict]:
    vulns = []

    try:
        ctx = ssl.create_default_context()
        conn = ctx.wrap_socket(socket.socket(socket.AF_INET), server_hostname=domain)
        conn.settimeout(10)
        conn.connect((domain, 443))

        protocol = conn.version()
        cipher = conn.cipher()
        cert = conn.getpeercert()
        conn.close()

        # Deprecated protocol
        if protocol and any(old in protocol for old in ("TLSv1.0", "TLSv1.1", "SSLv")):
            vulns.append(_vuln(f"Deprecated TLS: {protocol}",
                f"Server supports {protocol}, which is deprecated and insecure. Only TLS 1.2+ should be accepted.",
                "high", domain))

        # Weak cipher
        if cipher:
            name = cipher[0].upper()
            if any(w in name for w in ("RC4", "DES", "3DES", "NULL", "EXPORT", "MD5")):
                vulns.append(_vuln(f"Weak Cipher: {cipher[0]}",
                    f"Negotiated weak cipher {cipher[0]}. Attackers may decrypt HTTPS traffic.",
                    "high", domain))

        # Wildcard certificate
        if cert:
            for _, val in cert.get("subjectAltName", ()):
                if val.startswith("*."):
                    vulns.append(_vuln("Wildcard SSL Certificate",
                        f"Using wildcard cert ({val}). If the private key is compromised, all subdomains are affected.",
                        "low", domain))
                    break

    except ssl.SSLCertVerificationError as exc:
        vulns.append(_vuln("SSL Certificate Verification Failed",
            f"Certificate cannot be verified: {str(exc)[:250]}. Possible self-signed cert, mismatch, or MITM.",
            "critical", domain))
    except ConnectionRefusedError:
        vulns.append(_vuln("HTTPS Unavailable (Port 443 Closed)",
            "Server does not accept HTTPS. All traffic is unencrypted and can be intercepted.",
            "critical", domain))
    except (socket.timeout, OSError):
        pass
    except Exception as exc:
        logger.warning(f"deep SSL scan failed for {domain}: {exc}")

    return vulns


# ═══════════════════════════════════════════════════════════════════════
#  HELPERS
# ═══════════════════════════════════════════════════════════════════════

def _vuln(title: str, description: str, severity: str, file_path: str, cve_id: str | None = None) -> dict:
    d: dict = {
        "module": "domain_intel",
        "title": title,
        "description": description,
        "severity": severity,
        "file_path": file_path,
        "line_number": None,
    }
    if cve_id:
        d["cve_id"] = cve_id
    return d


def _dig_txt(name: str) -> str:
    return _run_cmd(["dig", "+short", "TXT", name])


def _run_cmd(cmd: list[str], timeout: int = 10) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return r.stdout.strip()
    except (FileNotFoundError, subprocess.TimeoutExpired, Exception):
        return ""
