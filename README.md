# DevFlow – AI Developer Workspace

DevFlow is a full-stack developer productivity SaaS platform built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **Python FastAPI + PostgreSQL + Alembic**.

## Architecture

- `frontend/` – Next.js App Router frontend with dark-first UI (`#0B1120`), theme toggle, accessible authentication, and workspace dashboard.
- `backend/` – FastAPI modular REST API (`/api/v1`), SQLAlchemy 2.0 ORM, Alembic migrations, JWT access + rotating refresh tokens, RBAC, and audit logging.
- `docker-compose.yml` – PostgreSQL 16, Redis 7, FastAPI backend, and Next.js frontend.

## Quick Start (Local Development)

1. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Ensure PostgreSQL 16 is running and `DATABASE_URL` in `.env` points to your PostgreSQL database.

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv .venv
   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload --port 8000
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Run Tests**
   - Backend: `cd backend && pytest`
   - Frontend: `cd frontend && npm test`

See [DEVELOPMENT.md](./DEVELOPMENT.md) for phased progress, credentials setup, and architecture notes.
