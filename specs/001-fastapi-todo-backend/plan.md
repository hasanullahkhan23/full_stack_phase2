# Implementation Plan: FastAPI Todo Backend

**Branch**: `001-fastapi-todo-backend` | **Date**: 2026-03-06 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-fastapi-todo-backend/spec.md`

---

## Summary

Build a production-grade FastAPI backend that serves as the sole server for the already-completed Next.js frontend. The backend implements Better Auth's HTTP session protocol natively in Python (sign-up, sign-in, get-session, sign-out endpoints) and provides authenticated task CRUD endpoints under `/api/{user_id}/tasks`. All data is persisted in Neon PostgreSQL via SQLModel (SQLAlchemy 2.0 + Pydantic). The frontend requires zero changes to work against this backend.

---

## Technical Context

**Language/Version**: Python 3.11+
**Primary Dependencies**: FastAPI 0.115+, SQLModel 0.0.21+, asyncpg, Alembic, passlib[bcrypt], pydantic-settings, uvicorn
**Storage**: Neon Serverless PostgreSQL (async via asyncpg)
**Testing**: pytest + httpx (async test client)
**Target Platform**: Linux server (Docker-compatible); local dev on macOS/Windows
**Project Type**: Backend API (web application — `backend/` layer of monorepo)
**Performance Goals**: Task list response < 500ms p95; auth operations < 1s p95; handles 100 concurrent users
**Constraints**: No frontend modifications; must implement Better Auth's exact HTTP protocol; all auth via session tokens (not JWT); ORM must be SQLModel per constitution
**Scale/Scope**: Single-user-type app; ~100 concurrent users; no multi-tenancy; single region

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-First Development | ✅ PASS | `spec.md` exists with FR, Acceptance Scenarios, and Success Criteria. No code written yet. |
| II. Agentic Development | ✅ PASS | Following `sp.specify → sp.plan → sp.tasks → sp.implement` workflow. |
| III. Iterative Refinement | ✅ PASS | Any corrections will flow back through the spec pipeline. No manual code edits planned. |
| IV. Separation of Concerns | ✅ PASS | `backend/` is cleanly separated from `frontend/`. API contracts defined here in `specs/`. DB schema in `data-model.md` before any ORM model is generated. |
| V. Single Source of Truth | ✅ PASS | `specs/001-fastapi-todo-backend/` is the authoritative source. `plan.md` and `data-model.md` precede any implementation. |

**All gates PASS. Proceeding to Phase 1 design.**

**API Standard Compliance** (constitution section: API & Security Standards):
- All task endpoints under `/api/` ✅
- All task endpoints require valid session token (equivalent to Bearer auth) ✅
- All task queries filter by `user_id` ✅
- Secrets from environment variables ✅
- Core task endpoints match constitution pattern ✅

---

## Project Structure

### Documentation (this feature)

```text
specs/001-fastapi-todo-backend/
├── plan.md              # This file (/sp.plan command output)
├── research.md          # Phase 0 output — auth strategy, ORM, endpoint decisions
├── data-model.md        # Phase 1 output — DB schema, field specs, migration strategy
├── quickstart.md        # Phase 1 output — local dev setup, env vars
├── contracts/
│   ├── auth-contract.md     # Better Auth protocol endpoints
│   └── tasks-contract.md    # Task CRUD endpoints
└── tasks.md             # Phase 2 output (/sp.tasks command — NOT created by /sp.plan)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── main.py              # FastAPI app factory; mounts routers; CORS; startup
│   ├── config.py            # pydantic-settings: NEON_DB_URL, BETTER_AUTH_SECRET, ALLOWED_ORIGINS
│   ├── database.py          # Async SQLModel engine; AsyncSession dependency
│   ├── dependencies.py      # get_current_user: validates Bearer token → User
│   ├── models/
│   │   ├── user.py          # User SQLModel (table=True)
│   │   ├── session.py       # Session SQLModel (table=True)
│   │   └── task.py          # Task SQLModel (table=True)
│   ├── schemas/
│   │   ├── auth.py          # SignUpRequest, SignInRequest, SessionResponse, UserResponse
│   │   └── task.py          # TaskCreate, TaskUpdate, TaskResponse
│   ├── routers/
│   │   ├── auth.py          # POST /api/auth/sign-up/email, sign-in, GET get-session, POST sign-out
│   │   └── tasks.py         # GET/POST /api/{user_id}/tasks; PUT/DELETE/PATCH /api/{user_id}/tasks/{id}[/complete]
│   └── services/
│       ├── auth_service.py  # create_user, authenticate_user, create_session, get_session_by_token
│       └── task_service.py  # get_tasks, create_task, update_task, delete_task, toggle_task
├── migrations/
│   ├── env.py               # Alembic env with SQLModel metadata
│   ├── script.py.mako
│   └── versions/
│       └── 001_initial_schema.py
├── tests/
│   ├── conftest.py          # Test DB setup, async client fixture
│   ├── test_auth.py         # Sign up, sign in, get-session, sign-out scenarios
│   └── test_tasks.py        # CRUD, toggle, ownership enforcement
├── alembic.ini
├── requirements.txt
└── .env.example
```

**Structure Decision**: Single backend project within the monorepo's `backend/` directory. Follows Option 2 (web application) from the plan template — backend-only layer with clean separation from `frontend/`. Uses `app/` as the Python package root. No shared code with frontend.

---

## Architecture Decisions

### 1. Authentication: Native Better Auth Protocol Implementation

The backend implements Better Auth's HTTP endpoints directly in Python. No Node.js process required.

**Auth flow**:
1. Frontend calls `authClient.signUp.email()` → `POST /api/auth/sign-up/email`
2. Backend creates `user` + `session` records; generates 32-byte random session token
3. Backend returns `{ token, user }` and sets `better-auth.session_token` cookie
4. Frontend calls `authClient.getSession()` → `GET /api/auth/get-session` (with cookie)
5. Backend returns `{ session: { token, ... }, user: { ... } }`
6. Frontend's `lib/api.ts` extracts `session.token` and sends as `Authorization: Bearer <token>`
7. Task endpoints call `get_current_user` dependency → queries `session` table → returns `User`

See `contracts/auth-contract.md` for exact request/response shapes.

### 2. Session Token Validation (Task Endpoints)

```
Request → Extract "Authorization: Bearer <token>" header
        → SELECT * FROM session WHERE token = :token
        → If not found or expires_at < NOW() → 401
        → Extract user_id from session
        → Verify URL {user_id} == session.user_id → 403 if mismatch
        → Inject User into route handler
```

### 3. ORM: SQLModel (Table + Pydantic in One)

SQLModel models serve dual purpose: SQLAlchemy table definition AND Pydantic response schema. This eliminates the need for separate ORM models and API schemas for the entities.

Separate `schemas/` Pydantic models are used only for **request bodies** (where input differs from table shape, e.g., no `id`, `user_id`, `created_at` in create payload).

### 4. Database: Async with asyncpg

All database operations use `AsyncSession` from SQLAlchemy (via SQLModel's async support). The async engine connects to Neon PostgreSQL via `asyncpg` driver. Connection string format: `postgresql+asyncpg://...`.

### 5. CORS Configuration

```python
CORSMiddleware(
    allow_origins=settings.ALLOWED_ORIGINS,  # from env
    allow_credentials=True,   # required for cookies
    allow_methods=["*"],
    allow_headers=["*"],
)
```

`allow_credentials=True` is required because the auth flow uses HTTP cookies (`better-auth.session_token`).

### 6. Endpoint Method Alignment with Frontend

| Frontend call | Method | Backend route |
|---------------|--------|--------------|
| `getTasks` | `GET` | `/api/{user_id}/tasks` |
| `createTask` | `POST` | `/api/{user_id}/tasks` |
| `updateTask` | `PUT` | `/api/{user_id}/tasks/{id}` |
| `deleteTask` | `DELETE` | `/api/{user_id}/tasks/{id}` |
| `toggleComplete` | `PATCH` | `/api/{user_id}/tasks/{id}/complete` |

Note: `updateTask` uses `PUT` (full replacement), not `PATCH`. The frontend always sends all four fields. No partial update needed.

### 7. Task List Returns All (No Pagination in v1)

The frontend fetches all tasks and filters/sorts client-side (`use-tasks.ts`). The `GET /api/{user_id}/tasks` endpoint returns a flat JSON array of all user's tasks. Optional query params (`?completed=`, `?priority=`) are supported for direct API consumers but the frontend does not use them.

---

## Data Model Summary

See `data-model.md` for full schema.

| Table | Key Fields | Indexes |
|-------|-----------|---------|
| `user` | id (PK), email (UNIQUE), name, hashed_password, email_verified, created_at, updated_at | email |
| `session` | id (PK), user_id (FK), token (UNIQUE), expires_at, created_at, updated_at | token, user_id |
| `task` | id (PK), user_id (FK), title, description, completed, priority, due_date, created_at, updated_at | user_id, (user_id, created_at DESC), due_date |

---

## Security Model

| Concern | Approach |
|---------|----------|
| Password storage | bcrypt via passlib, work factor 12 |
| Session tokens | 32-byte URL-safe random strings (`secrets.token_urlsafe(32)`) |
| Session expiry | 30 days; server-side invalidation on sign-out |
| Task ownership | All queries: `WHERE user_id = :current_user_id`; URL user_id verified against session |
| Input validation | Pydantic models on all request bodies |
| CORS | Configured via `ALLOWED_ORIGINS` env var; credentials allowed |
| Secrets | All secrets in environment variables; no hardcoding |
| Error messages | Generic messages for auth failures (never reveal which field failed) |
| DB errors | Caught and returned as 503; internal details never exposed |

---

## Dependencies (`requirements.txt`)

```
fastapi>=0.115.0
uvicorn[standard]>=0.30.0
sqlmodel>=0.0.21
asyncpg>=0.29.0
alembic>=1.13.0
passlib[bcrypt]>=1.7.4
pydantic-settings>=2.0.0
python-multipart>=0.0.9
httpx>=0.27.0
pytest>=8.0.0
pytest-asyncio>=0.23.0
```

---

## Implementation Phases (for `/sp.tasks`)

### Phase A — Foundation (Database + Config)
1. `requirements.txt` and `alembic.ini`
2. `app/config.py` — pydantic-settings
3. `app/database.py` — async engine + session dependency
4. `app/models/user.py`, `session.py`, `task.py` — SQLModel tables
5. Alembic migration: `001_initial_schema.py`

### Phase B — Auth Layer
6. `app/schemas/auth.py` — request/response schemas
7. `app/services/auth_service.py` — create_user, authenticate, create_session, get_session
8. `app/routers/auth.py` — 4 Better Auth endpoints
9. `app/dependencies.py` — `get_current_user` dependency

### Phase C — Task Layer
10. `app/schemas/task.py` — TaskCreate, TaskUpdate, TaskResponse
11. `app/services/task_service.py` — CRUD + toggle
12. `app/routers/tasks.py` — 5 task endpoints

### Phase D — App Assembly + Dev Experience
13. `app/main.py` — app factory, CORS, router mounts, health endpoint
14. `.env.example`, `quickstart.md` (already generated)
15. `tests/conftest.py`, `tests/test_auth.py`, `tests/test_tasks.py`

---

## Complexity Tracking

No constitution violations to justify. All complexity is minimum required:

- No repository pattern (direct service → db session, sufficient for this scale)
- No caching layer (Neon handles connection pooling; task list is small)
- No background tasks (no async jobs needed)
- No separate API versioning (single version, v1 implicit)
