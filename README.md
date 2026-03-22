# VulnScout - Security Vulnerability Scanner

VulnScout is a full-stack SaaS application for automated security vulnerability scanning. It scans GitHub repositories, domains, and code for security vulnerabilities using multiple scanning engines and AI-powered fix suggestions.

## Features

- **SAST Analysis** - Static code analysis with Semgrep and Bandit
- **Secret Detection** - Finds hardcoded credentials with detect-secrets
- **Dependency Scanning** - Checks npm and PyPI packages against CVE databases via OSV.dev
- **HTTP Security Headers** - Scans domains for missing security headers and SSL issues
- **AI Pattern Detection** - Custom regex patterns for common insecure coding practices
- **AI Fix Suggestions** - Google Gemini generates actionable remediation with code examples
- **PDF Reports** - Downloadable detailed security reports
- **Risk Scoring** - Severity-weighted risk score (0-100) per scan

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), Tailwind CSS, TypeScript |
| Backend | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 with SQLAlchemy ORM |
| Queue | Redis + Celery |
| Auth | Supabase Auth (email + OAuth) |
| AI | Google Gemini 1.5 Pro |
| Container | Docker + docker-compose |

## Quick Start

### Prerequisites

- Docker and docker-compose
- A Supabase project (free tier works)
- A Google Gemini API key (optional but recommended)

### Setup

1. Clone the repository and navigate to the project:

```bash
cd VulnScout
```

2. Copy the environment example and fill in your credentials:

```bash
cp frontend/.env.local.example frontend/.env.local
```

3. Create a `.env` file in the root:

```bash
cat > .env << EOF
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-gemini-api-key
SECRET_KEY=$(openssl rand -hex 32)
EOF
```

4. Start all services:

```bash
docker-compose up --build
```

5. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## Project Structure

```
VulnScout/
├── docker-compose.yml          # All services
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── models.py               # SQLAlchemy models
│   ├── schemas.py              # Pydantic schemas
│   ├── auth.py                 # Supabase auth middleware
│   ├── celery_app.py           # Celery configuration
│   ├── tasks.py                # Async scan tasks
│   ├── routers/
│   │   ├── scans.py            # Scan API endpoints
│   │   └── dashboard.py        # Dashboard stats endpoints
│   └── scanner/
│       ├── orchestrator.py     # Scan orchestration
│       ├── sast_scanner.py     # Semgrep + Bandit
│       ├── secret_scanner.py   # detect-secrets
│       ├── dependency_scanner.py # Safety + OSV.dev
│       ├── headers_scanner.py  # HTTP headers + SSL
│       ├── ai_pattern_scanner.py # Regex pattern matching
│       └── gemini_ai.py        # Google Gemini integration
└── frontend/
    └── src/
        ├── app/                # Next.js App Router pages
        ├── components/         # React components
        ├── lib/                # Utilities and API client
        └── types/              # TypeScript types
```

## API Endpoints

### Scans
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scans/start` | Start a new scan |
| GET | `/api/scans/` | List all scans |
| GET | `/api/scans/{id}` | Get scan details + vulnerabilities |
| GET | `/api/scans/{id}/report` | Download PDF report |
| POST | `/api/scans/{id}/fix` | Generate AI fix for vulnerability |
| POST | `/api/scans/{id}/vulnerabilities/{vuln_id}/mark-fixed` | Mark as fixed |
| DELETE | `/api/scans/{id}` | Delete scan |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Aggregate statistics |
| GET | `/api/dashboard/trends` | Risk score trends |

## Scanner Modules

### SAST Scanner
- Uses Semgrep with OWASP Top 10, Python, JavaScript, and Secrets rulesets
- Uses Bandit for Python-specific security issues
- Detects: SQL injection, XSS, command injection, insecure deserialization

### Secret Scanner
- Uses detect-secrets to find hardcoded credentials
- Detects: API keys, passwords, AWS credentials, private keys, tokens

### Dependency Scanner
- Uses Safety CLI for Python (requirements.txt)
- Queries OSV.dev API for npm packages (package.json)
- Reports CVE IDs and severity

### Headers Scanner
- Checks for 7 critical security headers (CSP, HSTS, X-Frame-Options, etc.)
- Validates SSL certificate expiry
- Tests for open redirect vulnerabilities
- Detects server version disclosure

### AI Pattern Scanner
- 11 custom vulnerability patterns using regex
- Covers: eval injection, SQL concatenation, debug mode, weak crypto, pickle deserialization, CORS wildcards, hardcoded credentials

## Security Notes

- All scans require explicit consent confirmation
- Rate limited to 10 scans/day on free tier
- Code is stored temporarily (24 hours max) then deleted
- All communication is encrypted with TLS
- Unauthorized scanning is prohibited (see Terms of Service)

## Environment Variables

### Backend
| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `SECRET_KEY` | JWT signing secret | Yes |
| `SUPABASE_URL` | Supabase project URL | Optional* |
| `SUPABASE_ANON_KEY` | Supabase anon key | Optional* |
| `GEMINI_API_KEY` | Google Gemini API key | Optional |

*Without Supabase, the app runs in dev mode with basic JWT auth.

### Frontend
| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_API_URL` | Backend API URL |

## License

MIT License - See LICENSE file for details.
