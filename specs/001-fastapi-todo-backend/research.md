# Research: FastAPI Todo Backend

**Branch**: `001-fastapi-todo-backend` | **Date**: 2026-03-06 | **Phase**: 0 – Outline & Research

---

## Decision 1: Better Auth Integration Strategy

**Decision**: FastAPI implements Better Auth's HTTP protocol natively in Python — no Node.js sidecar required.

**Rationale**: The frontend's `better-auth/client` sends standard HTTP requests to fixed endpoints (`/api/auth/sign-up/email`, `/api/auth/sign-in/email`, `/api/auth/get-session`, `/api/auth/sign-out`). These are simple JSON REST calls with cookie-based session management. The FastAPI backend can implement this protocol directly using Python, writing sessions to the same PostgreSQL database. This avoids infrastructure complexity (no Node.js subprocess, no reverse proxy), keeps the stack simple, and satisfies the FR-024 requirement that auth endpoints are compatible with the frontend's auth client.

**Alternatives Considered**:
- _Better Auth as Next.js API routes (port 3000)_: Would require changing `NEXT_PUBLIC_AUTH_URL` in the frontend — violates "no frontend modification" constraint.
- _Node.js sidecar for auth_: Additional process to manage, increased deployment complexity, unnecessary for a hackathon-scope project.
- _JWT-only with Better Auth in JWT mode_: Would require frontend reconfiguration. Better Auth's default is session-based, not JWT.

---

## Decision 2: ORM — SQLModel (not raw SQLAlchemy 2.0)

**Decision**: Use SQLModel (which wraps SQLAlchemy 2.0 + Pydantic) as the ORM layer.

**Rationale**: The project constitution mandates SQLModel. SQLModel inherits all of SQLAlchemy 2.0's capabilities (async engine, alembic compatibility, connection pooling) while providing Pydantic-compatible model definitions — eliminating duplicate model/schema definitions. Table models double as Pydantic response schemas with minimal boilerplate.

**Alternatives Considered**:
- _Raw SQLAlchemy 2.0_: More verbose; requires separate Pydantic schemas for all endpoints. Constitution prohibits it explicitly.
- _Tortoise ORM / Beanie_: Not aligned with the project constitution tech stack.

---

## Decision 3: Session Token Strategy

**Decision**: Store opaque session tokens in a `session` table in PostgreSQL. Tokens are 32-byte URL-safe random strings. Task endpoints validate tokens via `Authorization: Bearer <token>` header lookup.

**Rationale**:
- Better Auth client stores the session token in a `better-auth.session_token` cookie after sign-in
- `authClient.getSession()` returns `{ data: { session: { token }, user: {} } }`
- `lib/api.ts` extracts this token and sends it as `Authorization: Bearer <token>` for all task requests
- FastAPI validates the token by querying the `session` table; if found and not expired, the session's `user_id` is used for all subsequent queries
- This is simpler than JWT (no signing/verification library needed) and fully compatible with how Better Auth manages sessions

**Alternatives Considered**:
- _JWT tokens_: Would require Better Auth to be configured in JWT mode. The frontend uses standard session mode by default.
- _Redis session store_: Adds infrastructure dependency; PostgreSQL is sufficient at this scale.

---

## Decision 4: Endpoint URL Pattern

**Decision**: Task endpoints follow `/api/{user_id}/tasks` pattern (matching both the constitution and the frontend's actual API calls).

**Evidence from frontend** (`lib/api.ts`):
```
GET  /api/${userId}/tasks
POST /api/${userId}/tasks
PUT  /api/${userId}/tasks/${id}
DELETE /api/${userId}/tasks/${id}
PATCH  /api/${userId}/tasks/${id}/complete
```

**Security note**: Even though `user_id` is in the URL, the backend **must** independently verify from the session that the authenticated user matches the URL `user_id`. The URL `user_id` is a routing hint, not a trust boundary.

---

## Decision 5: Server-Side vs. Client-Side Filtering/Pagination

**Decision**: The backend returns the full task list for `GET /api/{user_id}/tasks`. Filtering and sorting are done client-side by the frontend.

**Evidence**: `use-tasks.ts` fetches all tasks via `getTasks(userId)` and applies filtering (`filter === 'active'`, `filter === 'completed'`) and sorting (`due_date`, `priority`, `created_at`) entirely in React state. No query parameters are passed from the frontend. Backend adds optional query param support (`?completed=`, `?priority=`) for future use / direct API consumers, but these default to returning all.

**Rationale**: Adding server-side filtering would require frontend changes (violating FR-023). Keeping the backend simple here is the correct minimal viable approach.

---

## Decision 6: Task Update Method — PUT (not PATCH)

**Decision**: Task update uses `PUT /api/{user_id}/tasks/{id}` (full replacement), not `PATCH` (partial update).

**Evidence**: `lib/api.ts` uses `method: 'PUT'` for `updateTask()`. The `UpdateTaskPayload` always includes all four fields: `{ title, description, due_date, priority }`. This is a full-replace pattern.

---

## Decision 7: Password Hashing

**Decision**: Use `bcrypt` via the `passlib[bcrypt]` package for password hashing. Work factor: 12.

**Rationale**: bcrypt is the industry standard for password hashing. passlib provides a well-maintained Python wrapper. Work factor 12 balances security (resistant to GPU attacks) and performance (<100ms on modern hardware).

---

## Decision 8: Project Structure

**Decision**: Use the `backend/app/` structure from the spec, organized as: `routers/`, `models/`, `schemas/`, `services/`, `dependencies.py`, `config.py`, `database.py`, `main.py`.

**Note**: The constitution separates frontend and backend cleanly. No shared code between layers. API contracts documented in `specs/`. Database schemas defined here in `data-model.md` before any ORM model is generated.

---

## Key Integration Facts (from Frontend Code Analysis)

| Concern | Finding |
|---------|---------|
| Auth client base URL | `http://localhost:8000` (FastAPI port) |
| Auth endpoints prefix | `/api/auth/` (Better Auth default) |
| Task base URL | `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`) |
| Task endpoint pattern | `/api/{userId}/tasks` |
| Auth token in task requests | `Authorization: Bearer <session_token>` |
| Session token source | `authClient.getSession()` → `data.session.token` |
| Task response shape | `{ id, user_id, title, description, completed, due_date, priority, created_at, updated_at }` |
| Create payload | `{ title, description \| null, due_date \| null, priority }` |
| Update payload | `{ title, description \| null, due_date \| null, priority }` (full PUT, no `completed` field) |
| Toggle endpoint | `PATCH /api/{userId}/tasks/{id}/complete` |
| Error format expected | `{ detail: "<message>" }` (FastAPI default — used in `handleResponse`) |
| Date format for `due_date` | ISO 8601 date `"YYYY-MM-DD"` |
| Datetime format | ISO 8601 datetime string |

---

## Resolved NEEDS CLARIFICATION Items

_None were flagged in the spec. All decisions made with evidence from frontend code analysis._
