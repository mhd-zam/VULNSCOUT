import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# Cache to avoid duplicate API calls for same vulnerability type
_fix_cache: dict = {}


def generate_fix(vulnerability: dict) -> str:
    """Generate AI-powered fix suggestion using Google Gemini."""

    # Create cache key from vulnerability type + severity
    cache_key = f"{vulnerability.get('title', '')}:{vulnerability.get('severity', '')}"

    if cache_key in _fix_cache:
        return _fix_cache[cache_key]

    api_key = os.environ.get("GEMINI_API_KEY")

    if not api_key:
        return _generate_fallback_fix(vulnerability)

    try:
        import google.generativeai as genai

        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-pro")

        prompt = f"""
        You are a security expert. A vulnerability was found:

        Type: {vulnerability['title']}
        Severity: {vulnerability['severity']}
        Description: {vulnerability.get('description', 'No description provided')}
        File: {vulnerability.get('file_path', 'N/A')}
        Line: {vulnerability.get('line_number', 'N/A')}

        Provide:
        1. A plain English explanation of this vulnerability and why it is dangerous
        2. Step-by-step fix instructions
        3. A before/after code example showing the fix

        Be concise and practical. Format with clear sections.
        """

        response = model.generate_content(prompt)
        fix_text = response.text

        # Cache the result
        _fix_cache[cache_key] = fix_text
        return fix_text

    except ImportError:
        logger.warning("google-generativeai not installed")
        return _generate_fallback_fix(vulnerability)
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return _generate_fallback_fix(vulnerability)


def _generate_fallback_fix(vulnerability: dict) -> str:
    """Generate a basic fix suggestion without AI."""

    title = vulnerability.get('title', 'Security Issue')
    severity = vulnerability.get('severity', 'medium')
    description = vulnerability.get('description', '')

    fallback_fixes = {
        "sql": """
**SQL Injection Fix**

1. Use parameterized queries or an ORM instead of string concatenation
2. Never build SQL queries with user input directly

Before: `query = "SELECT * FROM users WHERE id = " + user_id`
After: `cursor.execute("SELECT * FROM users WHERE id = %s", (user_id,))`
""",
        "eval": """
**Code Injection Fix**

1. Never use eval() or exec() with user-controlled input
2. Use safe alternatives like ast.literal_eval() for parsing data
3. If dynamic code execution is required, use a sandbox

Before: `eval(user_input)`
After: `import ast; ast.literal_eval(user_input)  # Only for literals`
""",
        "secret": """
**Hardcoded Secret Fix**

1. Remove the hardcoded secret from source code immediately
2. Rotate/invalidate the exposed credential
3. Use environment variables or a secrets manager

Before: `api_key = "sk-abc123..."`
After: `api_key = os.environ.get("API_KEY")`
""",
        "cors": """
**CORS Configuration Fix**

1. Never use wildcard (*) for CORS origins in production
2. Specify exact allowed origins

Before: `allow_origins=["*"]`
After: `allow_origins=["https://yourdomain.com"]`
""",
        "crypto": """
**Weak Cryptography Fix**

1. Replace MD5/SHA1 with bcrypt, Argon2, or PBKDF2 for passwords
2. Use SHA-256 or better for non-password hashing

Before: `hashlib.md5(password.encode()).hexdigest()`
After: `import bcrypt; bcrypt.hashpw(password.encode(), bcrypt.gensalt())`
""",
    }

    # Match to a fix template
    title_lower = title.lower()
    for key, fix in fallback_fixes.items():
        if key in title_lower or key in description.lower():
            return fix

    return f"""
**Security Issue: {title}**

Severity: {severity.upper()}

{description}

**Recommended Action:**
1. Review the flagged code location carefully
2. Follow OWASP security guidelines for this vulnerability type
3. Test the fix in a non-production environment before deploying
4. Consider adding automated security tests to prevent regression

For detailed guidance, consult the OWASP Top 10: https://owasp.org/www-project-top-ten/
"""
