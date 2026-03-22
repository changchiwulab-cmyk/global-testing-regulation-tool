# ─── 全球檢測法規工具 — Local Development ─────────────────────────────
.PHONY: dev backend frontend test install clean

# Start both backend + frontend (background backend, foreground frontend)
dev: backend-bg frontend

# ─── Backend ──────────────────────────────────────────────────────────
backend:
	cd backend && .venv/bin/uvicorn main:app --reload --host 0.0.0.0 --port 8000

backend-bg:
	@echo "🚀 Starting backend on http://localhost:8000 ..."
	@cd backend && .venv/bin/uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
	@sleep 2

# ─── Frontend ─────────────────────────────────────────────────────────
frontend:
	cd frontend && npm run dev -- --port 3000

# ─── Tests ────────────────────────────────────────────────────────────
test:
	cd backend && .venv/bin/python -m pytest tests/ -v

test-quick:
	cd backend && .venv/bin/python -m pytest tests/ -q

# ─── Install / Setup ─────────────────────────────────────────────────
install:
	cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
	cd frontend && npm install

install-backend:
	cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

install-frontend:
	cd frontend && npm install

# ─── Database ─────────────────────────────────────────────────────────
seed:
	cd backend && .venv/bin/python scripts/seed_comprehensive.py

# ─── Cleanup ──────────────────────────────────────────────────────────
clean:
	@-lsof -ti:8000 | xargs kill -9 2>/dev/null || true
	@-lsof -ti:3000 | xargs kill -9 2>/dev/null || true
	@echo "Ports 8000 and 3000 cleared."
