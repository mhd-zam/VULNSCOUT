.PHONY: up down build rebuild logs frontend backend db redis worker status clean prune

# ── Start / Stop ──────────────────────────────────────────────
up:
	docker compose up -d

down:
	docker compose down

restart:
	docker compose down && docker compose up -d

# ── Build ─────────────────────────────────────────────────────
build:
	docker compose build

rebuild:
	docker compose build --no-cache

rebuild-frontend:
	docker compose build --no-cache frontend && docker compose up -d frontend

rebuild-backend:
	docker compose build --no-cache backend && docker compose up -d backend celery_worker

# ── Logs ──────────────────────────────────────────────────────
logs:
	docker compose logs -f

logs-frontend:
	docker compose logs -f frontend

logs-backend:
	docker compose logs -f backend

logs-worker:
	docker compose logs -f celery_worker

# ── Individual services ───────────────────────────────────────
frontend:
	docker compose up -d --build frontend

backend:
	docker compose up -d --build backend

worker:
	docker compose up -d --build celery_worker

db:
	docker compose up -d postgres

redis:
	docker compose up -d redis

# ── Status ────────────────────────────────────────────────────
status:
	docker compose ps

# ── Dev (local, no Docker) ────────────────────────────────────
dev-frontend:
	cd frontend && npm run dev

dev-backend:
	cd backend && uvicorn main:app --reload --port 8000

# ── Cleanup ───────────────────────────────────────────────────
clean:
	docker compose down -v

prune:
	docker system prune -f
	docker builder prune -f
