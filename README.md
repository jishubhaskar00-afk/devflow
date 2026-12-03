# DevFlow – AI Developer Workspace

DevFlow is a full-stack developer productivity and engineering workspace platform built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **FastAPI (Python, SQLAlchemy 2.0, PostgreSQL, Alembic, Redis)**.

It brings authentication, multi-tenant team workspaces with role-based access control (RBAC), GitHub OAuth account linking, notifications, and workspace analytics together into a unified developer hub—with database foundations initialized for projects, Kanban tasks, repositories, AI code reviews, bug tracking, and automated testing reports.

> **Current Implementation Status:** **Phase 1 (Core Foundation, Authentication, Workspaces & Dashboard Overview)** is fully implemented and tested. Routes and database schemas for **Phases 2–6** (Projects, Tasks & Boards, GitHub Repositories, AI Code Review, Bug Tracker, Documentation, Team Workspace, Testing Reports) are initialized in the codebase and ready for iterative rollout (see [DEVELOPMENT.md](./DEVELOPMENT.md)).

---

## Table of Contents

- [Overview](#overview)
- [Uses of This Project](#uses-of-this-project)
- [Key Highlights](#key-highlights)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Developer Privacy & Security](#developer-privacy--security)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Testing & Verification](#testing--verification)
- [Roadmap](#roadmap)

---

## Overview

Modern engineering teams often juggle disconnected tools for authentication, team workspaces, task boards, GitHub pull requests, bug triage, CI test runs, and documentation. **DevFlow** solves this fragmentation by providing a single, multi-workspace developer control plane.

At its current stage, DevFlow provides:
- A **production-structured REST API** (`/api/v1`) powered by FastAPI, Pydantic v2, SQLAlchemy 2.0, and Alembic migrations.
- A **multi-tenant workspace model** where every user automatically gets a personal default workspace on signup and can create or switch between multiple isolated workspaces.
- A **dark-first, responsive Next.js App Router dashboard** with light/dark theme switching, single-flight JWT session refresh, workspace switcher, notifications center, and profile/security settings.
- **Pre-modeled relational tables** (`projects`, `tasks`, `bugs`, `github_repositories`, `pull_requests`, `code_reviews`, `test_runs`, `activity_logs`, `audit_logs`) ready for Phase 2–7 feature expansion.

---

## Uses of This Project

DevFlow can be used in several practical scenarios:

1. **All-in-One Engineering Workspace (SaaS Starter / Internal Platform)**
   - Serve as a unified portal for software teams to track projects, repositories, bugs, code reviews, and CI test metrics within isolated team workspaces.
2. **Secure Multi-Tenant SaaS Foundation**
   - Reuse the built-in authentication, rotating refresh tokens with reuse detection, RBAC workspace isolation (`X-Workspace-Id`), rate limiting, and audit logging as a production-minded starting point for developer-focused B2B SaaS products.
3. **GitHub-Connected Developer Operations Hub**
   - Link developer accounts via GitHub OAuth (`read:user`, `user:email`, `repo` scopes), encrypt OAuth tokens at rest, and build automated PR review, repository sync, and GitHub Actions test reporting workflows on top of the existing schema.
4. **AI-Assisted Engineering Workflow Platform**
   - Extend the initialized `CodeReview`, `Bug`, and documentation modules with Gemini or OpenAI integrations (pre-configured via `AI_PROVIDER`, `GEMINI_API_KEY`, and `OPENAI_API_KEY`).

---

## Key Highlights

- **Multi-Workspace Isolation & RBAC**: Scopes workspace operations via the `X-Workspace-Id` header with a 4-tier permission hierarchy (`owner` > `admin` > `developer` > `viewer`).
- **Hardened Session & Token Lifecycle**: Short-lived JWT access tokens paired with opaque rotating refresh tokens, automatic reuse detection, and full session revocation on password reset or token replay.
- **Single-Flight Client Token Refresh**: Prevents concurrent `401` refresh race conditions in the browser (`refreshSessionSingleFlight` in `frontend/lib/api.ts`).
- **Resilient Rate Limiting**: Sliding-window rate limiter backed by Redis in production/Docker with an automatic thread-safe in-memory fallback for zero-dependency local development.
- **Dark-First Accessible UI**: Built with Tailwind CSS, `#0B1120` dark palette, flicker-free theme initialization (`THEME_INIT_SCRIPT`), inline form validation, Caps Lock detection, password visibility toggles, and double-submit protection.
- **Containerized & Portable**: Full `docker-compose.yml` orchestration for PostgreSQL 16, Redis 7, FastAPI backend, and Next.js frontend, plus platform-independent UUID/GUID column support in SQLAlchemy.

---

## Features

### Implemented (Phase 1)

- **Authentication & Account Lifecycle (`/api/v1/auth`)**
  - Email + password registration (`POST /register`) with automatic default workspace provisioning
  - Sign-in (`POST /login`) with `remember_me` persistence (`localStorage` vs `sessionStorage` and extended refresh TTL)
  - Rotating refresh tokens (`POST /refresh`) and explicit logout revocation (`POST /logout`)
  - Email verification (`POST /verify-email`) and forgot/reset password flow (`POST /forgot-password`, `POST /reset-password`) with optional SMTP delivery (and safe dev preview tokens in non-production when SMTP is unconfigured)
  - GitHub OAuth sign-in & account linking (`GET /github/login`, `POST /github/callback`) with graceful notice when unconfigured
- **User Profile & Security (`/api/v1/users`)**
  - Fetch and update profile details (`full_name`, `job_title`, `bio`, `avatar_url`)
  - Authenticated password change (`POST /me/password`) with strength validation and audit logging
- **Workspaces & Member Management (`/api/v1/workspaces`)**
  - List user workspaces, create new workspaces with unique slug generation, list workspace members, and update member roles (`admin` / `owner` restricted, owner role protected)
- **Dashboard Overview & Notifications (`/api/v1/dashboard`)**
  - Workspace-scoped overview metrics (`GET /overview`) and Recharts visualization on `/dashboard`
  - Real-time notification feed (`GET /notifications`), mark single notification read, and mark all read
- **Dashboard Shell & UX**
  - Responsive sidebar navigation across all 11 workspace sections, workspace switcher & creation modal, quick-create menu, module search filter, notifications dropdown, and light/dark theme toggle

### Initialized Foundations (Phases 2–6)

The database models, Alembic migration (`20261201_0001_initial_foundation.py`), and Next.js dashboard routes are scaffolded for:
- **My Projects** (`/projects`) – Project lifecycle, deadlines, and linked repositories
- **Tasks & Boards** (`/tasks`) – Kanban boards, task assignment, priorities, and ordering
- **GitHub Repositories** (`/repositories`) – Repository import, branch/PR sync, and webhooks
- **AI Code Review** (`/code-review`) – Automated PR diff analysis and quality scoring
- **Bug Tracker** (`/bugs`) – Severity/priority triage and AI debugging assistance
- **Documentation** (`/documentation`) – AI-generated technical documentation
- **Team Workspace** (`/team`) – Member invitations, roles, and collaboration feed
- **Testing Reports** (`/testing`) – CI/CD workflow runs (`TestRun`) and pass/fail analytics

---

## Technology Stack

### Frontend
| Category | Technology |
| --- | --- |
| Framework | Next.js `^15.1.6` (App Router), React `^19.0.0` |
| Language | TypeScript `^5.7.2` |
| Styling & UI | Tailwind CSS `^3.4.17`, `clsx`, `tailwind-merge`, `lucide-react` |
| Animation & Charts | Framer Motion `^11.15.0`, Recharts `^2.15.0` |
| Testing & Quality | Vitest `^2.1.8`, React Testing Library, Playwright `^1.50.0`, ESLint `^9.17.0` |

### Backend
| Category | Technology |
| --- | --- |
| Framework | FastAPI (`>=0.115.0`), Uvicorn (`>=0.32.0`) |
| ORM & Migrations | SQLAlchemy `>=2.0.36`, Alembic `>=1.14.0`, `psycopg[binary]` (`>=3.2.3`) |
| Validation & Config | Pydantic `>=2.10.0`, `pydantic-settings`, `email-validator` |
| Security & Auth | `pyjwt[crypto]`, `bcrypt`, `cryptography` (Fernet) |
| HTTP & Caching | `httpx`, `redis` (`>=5.2.0`) |
| Testing | `pytest`, `pytest-asyncio` |

### Infrastructure
| Component | Technology |
| --- | --- |
| Primary Database | PostgreSQL 16 (`postgres:16-alpine`) |
| Cache / Rate Limiter | Redis 7 (`redis:7-alpine`) with in-memory fallback |
| Containers | Docker & Docker Compose (`docker-compose.yml`) |

---

## System Architecture

```text
+-------------------------------------------------------------------+
|                        Next.js 15 Frontend                        |
|  App Router UI  |  AuthContext  |  ThemeProvider  |  API Client   |
|  - Single-flight token refresh    - X-Workspace-Id scoping        |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST (/api/v1)
                                  v
+-------------------------------------------------------------------+
|                       FastAPI Backend API                         |
|  CORS + Security Headers Middleware  |  Unified Exception Handler |
|  Dependencies: JWT Auth, RBAC (require_workspace_role), RateLimit |
+---------+---------------------------+-------------------+---------+
          |                           |                   |
          v                           v                   v
+-------------------+     +-----------------------+   +-------------+
|   PostgreSQL 16   |     |        Redis 7        |   |  External   |
|  SQLAlchemy 2.0   |     | Sliding-Window Rate   |   |  Services   |
|  + Alembic Schema |     | Limiter (w/ In-Memory |   | - GitHub    |
|  - Users & Tokens |     | Fallback for Dev)     |   |   OAuth API |
|  - Workspaces     |     +-----------------------+   | - SMTP Mail |
|  - Projects/Tasks |                                 | - Gemini /  |
|  - Bugs/Reviews   |                                 |   OpenAI    |
|  - Audit Logs     |                                 |   (Phase 4) |
+-------------------+                                 +-------------+
```

### Request & Tenant Isolation Flow
1. The frontend stores tokens according to the user's `remember_me` choice (`localStorage` vs `sessionStorage`) and attaches `Authorization: Bearer <access_token>` and `X-Workspace-Id: <workspace_uuid>` to API requests.
2. FastAPI validates the `HS256` JWT access token (`type == "access"`), loads the active non-deleted `User`, and resolves workspace membership via `resolve_workspace_context`.
3. Endpoints protected by `require_workspace_role(min_role)` verify that the user's `WorkspaceMember.role` satisfies the minimum role hierarchy (`viewer` -> `developer` -> `admin` -> `owner`).
4. If an access token expires (`401`), the frontend runs `refreshSessionSingleFlight()` once across concurrent requests to rotate the refresh token via `POST /api/v1/auth/refresh`.

---

## Project Structure

```text
devflow/
├── .env.example                     # Root environment variable template
├── .gitignore
├── DEVELOPMENT.md                   # Detailed phase report & roadmap
├── README.md
├── docker-compose.yml               # PostgreSQL 16, Redis 7, Backend, Frontend
├── backend/
│   ├── .env.example
│   ├── Dockerfile
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 20261201_0001_initial_foundation.py
│   └── app/
│       ├── main.py                  # FastAPI app factory, CORS, security headers
│       ├── api/
│       │   ├── deps.py              # Bearer auth, workspace context & RBAC deps
│       │   └── v1/
│       │       ├── router.py        # /api/v1 router aggregation
│       │       ├── health.py        # DB health check endpoint
│       │       ├── auth.py          # Auth, refresh, password reset, GitHub OAuth
│       │       ├── users.py         # Profile & password management
│       │       ├── workspaces.py    # Workspace CRUD & member role updates
│       │       └── dashboard.py     # Overview metrics & notifications
│       ├── core/
│       │   ├── config.py            # Pydantic Settings configuration
│       │   ├── database.py          # SQLAlchemy engine & session management
│       │   ├── exceptions.py        # Standardized JSON error/validation handlers
│       │   ├── rate_limit.py        # Redis + in-memory sliding-window limiter
│       │   └── security.py          # Bcrypt, JWT, OAuth state, Fernet encryption
│       ├── models/
│       │   ├── base.py              # GUID, UUIDPrimaryKey, Timestamp, SoftDelete
│       │   ├── user.py              # User model
│       │   ├── auth.py              # RefreshToken, EmailVerificationToken, PasswordResetToken
│       │   ├── workspace.py         # Workspace, WorkspaceMember, WorkspaceRole
│       │   ├── project.py           # Project, Task, Bug
│       │   ├── github.py            # GitHubAccount, GitHubRepository, PullRequest
│       │   ├── review.py            # CodeReview, TestRun
│       │   └── notification.py      # Notification, ActivityLog, AuditLog
│       ├── schemas/                 # Pydantic request/response schemas
│       ├── services/                # Auth, Dashboard, Email, GitHub OAuth services
│       └── tests/                   # Pytest integration & RBAC test suite
└── frontend/
    ├── .env.example
    ├── Dockerfile
    ├── eslint.config.mjs
    ├── next.config.ts
    ├── package.json
    ├── playwright.config.ts
    ├── tailwind.config.ts
    ├── tsconfig.json
    ├── vitest.config.ts
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx               # Root layout & flicker-free theme script
    │   ├── page.tsx                 # Auth-aware root redirect
    │   ├── (auth)/                  # Login, Register, Forgot/Reset Password, Verify Email
    │   ├── (dashboard)/             # Dashboard shell + Overview, Settings, Notifications & Phase 2-6 pages
    │   └── auth/github/callback/    # GitHub OAuth callback handler
    ├── components/
    │   ├── dashboard/               # Phase module placeholder component
    │   ├── layout/                  # Responsive DashboardShell (sidebar, topbar, modals)
    │   └── ui/                      # Reusable Button, Input, Card, Badge primitives
    ├── e2e/                         # Playwright E2E specs
    ├── lib/                         # API client, AuthContext, ThemeContext, utilities
    ├── tests/                       # Vitest unit/component tests
    └── types/                       # Shared TypeScript interfaces
```

---

## Developer Privacy & Security

DevFlow incorporates defense-in-depth protections across authentication, data storage, tenant isolation, and HTTP transport:

- **Password Storage & Timing Protection**:
  - Passwords are pre-hashed with SHA-256 (base64-encoded to 44 ASCII bytes) before `bcrypt` (12 rounds) so long UTF-8 passwords never hit bcrypt's 72-byte truncation limit.
  - Failed login lookups execute a constant-time dummy bcrypt verification (`_DUMMY_BCRYPT_HASH`) to prevent user-enumeration via response timing.
  - Password complexity requires 8–128 characters containing at least one letter and one digit.
- **Rotating Refresh Tokens & Replay Detection**:
  - Refresh tokens (`40` random URL-safe bytes) and verification/reset tokens are never stored in plaintext—only their **SHA-256 hashes** are persisted.
  - Every `/auth/refresh` call rotates the refresh token and revokes the previous one.
  - **Reuse Detection**: If a previously revoked refresh token is presented again, DevFlow revokes **all active refresh tokens** for that user and logs an `auth.refresh.reuse_detected` warning in `audit_logs`.
  - Completing a password reset automatically revokes all active user sessions.
- **Encrypted Third-Party OAuth Credentials**:
  - GitHub OAuth access tokens are encrypted at rest using **Fernet symmetric encryption** (`TOKEN_ENCRYPTION_KEY`) in `github_accounts.encrypted_access_token`.
  - GitHub OAuth uses a short-lived (10-minute), signed JWT `state` parameter with a cryptographic nonce (`create_oauth_state` / `verify_oauth_state`) to mitigate CSRF attacks.
- **Workspace Isolation & Role-Based Access Control**:
  - Workspace data queries are scoped to the authenticated user's verified `WorkspaceMember` record and `X-Workspace-Id` header.
  - Role changes protect the workspace owner (`owner_id`) from unintended role modification and enforce minimum role thresholds (`owner`, `admin`, `developer`, `viewer`).
- **Rate Limiting & HTTP Hardening**:
  - Sliding-window rate limiting guards sensitive endpoints (`/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/forgot-password`), returning `429 Too Many Requests` with `Retry-After` headers.
  - Middleware attaches `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
  - CORS restricts origins, methods, and allowed headers (`Authorization`, `Content-Type`, `X-Workspace-Id`).
- **Frontend & Redirect Safety**:
  - `sanitizeNextPath` enforces single-leading-slash relative paths on `?next=` parameters to block open-redirect attacks.
  - Development preview tokens for email verification/password reset are suppressed whenever `APP_ENV=production` or SMTP is configured.
- **Auditability & Soft Deletion**:
  - Security-relevant events (registrations, login successes/failures, token reuse, logouts, password resets, profile/password changes, workspace creation, member role updates) are recorded in `audit_logs` with IP and user-agent metadata.
  - Core entities (`users`, `workspaces`, `projects`, `tasks`, `bugs`, `github_repositories`) use `SoftDeleteMixin` (`deleted_at`) to prevent accidental destructive data loss.

> **Production Security Checklist:** Always generate strong, unique values for `SECRET_KEY` and `TOKEN_ENCRYPTION_KEY` before deploying, configure `CORS_ORIGINS` / `FRONTEND_URL` to your exact HTTPS origins, and enable `SMTP_*` credentials so verification and reset tokens are only delivered via email.

---

## Quick Start

### Option 1: Docker Compose (Recommended)

1. **Create the environment file**
   ```bash
   cp .env.example .env
   ```
   Update `SECRET_KEY` and `TOKEN_ENCRYPTION_KEY` in `.env` (commands provided below).

2. **Start all services**
   ```bash
   docker compose up --build
   ```
   This starts:
   - **Frontend**: `http://localhost:3000`
   - **Backend API**: `http://localhost:8000` (runs `alembic upgrade head` automatically on startup)
   - **API Docs (Swagger / ReDoc)**: `http://localhost:8000/docs` and `http://localhost:8000/redoc`
   - **PostgreSQL 16**: `localhost:5432`
   - **Redis 7**: `localhost:6379`

---

### Option 2: Local Development (Without Docker)

#### Prerequisites
- **Python 3.12+** (tested on Python 3.14.6)
- **Node.js 22+** and `npm`
- **PostgreSQL 16** running locally (Redis 7 is optional in local dev; the rate limiter falls back to an in-memory store automatically)

#### 1. Configure Environment Variables
```bash
cp .env.example .env
```
If running backend and frontend separately outside Docker, ensure `DATABASE_URL` in `.env` (or `backend/.env`) points to your running PostgreSQL instance, and configure `frontend/.env.local` from `frontend/.env.example` if needed.

Generate secure keys:
```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

#### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows PowerShell:
# .\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

#### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:3000` to sign up or log in.

---

## Environment Configuration

Key variables defined in [`.env.example`](./.env.example):

| Variable | Purpose | Required in Local Dev |
| --- | --- | --- |
| `SECRET_KEY` | JWT & OAuth state signing key | Yes (use a random secret in prod) |
| `TOKEN_ENCRYPTION_KEY` | Fernet key for encrypting GitHub OAuth tokens | Recommended (derived fallback in non-prod) |
| `DATABASE_URL` | PostgreSQL connection string (`postgresql+psycopg://...`) | Yes |
| `REDIS_URL` | Redis URL for distributed sliding-window rate limiting | Optional (in-memory fallback) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Enable GitHub OAuth sign-in & repo permissions | Optional |
| `GITHUB_OAUTH_REDIRECT_URI` | OAuth callback URL (`http://localhost:3000/auth/github/callback`) | If GitHub OAuth enabled |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `OPENAI_API_KEY` | AI provider configuration for Phase 4 features | Optional (Phase 4) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Transactional email delivery | Optional (dev preview tokens returned when unset) |
| `NEXT_PUBLIC_API_URL` | Backend API base URL (`http://localhost:8000/api/v1`) | Yes |
| `NEXT_PUBLIC_APP_URL` | Frontend base URL (`http://localhost:3000`) | Yes |

---

## Testing & Verification

### Backend Tests
```bash
cd backend
pytest
```
Covers health checks, Alembic migrations, registration/login/refresh token rotation & reuse detection, workspace isolation, RBAC role enforcement, and dashboard overview/notifications (`test_health.py`, `test_auth.py`, `test_rbac_and_workspaces.py`, `test_dashboard.py`).

### Frontend Checks & Tests
```bash
cd frontend
npm test            # Vitest unit & component tests
npm run typecheck   # TypeScript type-check (tsc --noEmit)
npm run lint        # ESLint check
npm run build       # Production Next.js build verification
npm run test:e2e    # Playwright end-to-end tests
```

---

## Roadmap

- **Phase 1 (Complete):** Core architecture, JWT + rotating refresh auth, GitHub OAuth, multi-workspace RBAC, audit logging, dashboard overview, notifications, and settings.
- **Phase 2:** Project management CRUD, team invitations, task CRUD, and drag-and-drop Kanban boards.
- **Phase 3:** GitHub repository import, branches/commits/PR sync, and verified GitHub webhooks.
- **Phase 4:** AI Code Review engine, Bug Tracker + AI Bug Assistant, and AI Documentation Generator.
- **Phase 5:** Real-time WebSocket collaboration hub, threaded comments, `@username` mentions, and activity feed.
- **Phase 6:** GitHub Actions workflow runs, automated testing reports, and unified global search.
- **Phase 7:** Engineering analytics, changelog generator, project health scoring, Playwright CI, and production deployment hardening.

See [DEVELOPMENT.md](./DEVELOPMENT.md) for the detailed Phase 1 implementation report and verification notes.
