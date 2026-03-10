# Developer Quickstart: FastAPI Todo Backend

**Feature**: `001-fastapi-todo-backend` | **Date**: 2026-03-06

---

## Prerequisites

- Python 3.11+
- `pip` or `uv` package manager
- Access to a Neon PostgreSQL database (or local PostgreSQL)
- Node.js + the running Next.js frontend (separate repo/directory)

---

## 1. Clone and Navigate

```bash
cd full-stack-phase2/backend
```

---

## 2. Create Virtual Environment

```bash
python -m venv .venv

# Activate (macOS/Linux):
source .venv/bin/activate

# Activate (Windows):
.venv\Scripts\activate
```

---

## 3. Install Dependencies

```bash
pip install -r requirements.txt
```

---

## 4. Configure Environment

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# ─── Database ───────────────────────────────────────────────────
DATABASE_URL=postgresql+asyncpg://username:password@host/dbname?sslmode=require

# ─── Auth ───────────────────────────────────────────────────────
BETTER_AUTH_SECRET=your-secret-key-here-32-chars-minimum

# ─── CORS ───────────────────────────────────────────────────────
# Comma-separated list of allowed frontend origins
ALLOWED_ORIGINS=http://localhost:3000

# ─── App ────────────────────────────────────────────────────────
ENVIRONMENT=development
```

### Environment Variable Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Async PostgreSQL connection string (use `postgresql+asyncpg://`) |
| `BETTER_AUTH_SECRET` | Yes | Secret for session token signing (min 32 chars) |
| `ALLOWED_ORIGINS` | Yes | CORS origins (comma-separated, e.g., `http://localhost:3000`) |
| `ENVIRONMENT` | No | `development` or `production` (default: `development`) |

---

## 5. Run Database Migrations

```bash
alembic upgrade head
```

This creates the `user`, `session`, and `task` tables in your database.

**To roll back one migration**:
```bash
alembic downgrade -1
```

---

## 6. Start the Server

```bash
# Development (with hot reload):
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Production:
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

Server starts at: **http://localhost:8000**

---

## 7. Verify It's Working

```bash
# Health check
curl http://localhost:8000/health

# OpenAPI docs (browser)
open http://localhost:8000/docs
```

---

## 8. Connect the Frontend

Ensure the frontend's `.env.local` points to the running backend:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_AUTH_URL=http://localhost:8000
```

Start the frontend:
```bash
cd ../frontend
npm run dev
# or: bun dev
```

Navigate to **http://localhost:3000** — sign up, log in, and manage tasks.

---

## Project Structure

```
backend/
├── app/
│   ├── main.py             # FastAPI app, CORS, router registration
│   ├── config.py           # Settings via pydantic-settings
│   ├── database.py         # Async SQLModel engine + session dependency
│   ├── dependencies.py     # get_current_user FastAPI dependency
│   ├── models/
│   │   ├── user.py         # User SQLModel table
│   │   ├── session.py      # Session SQLModel table
│   │   └── task.py         # Task SQLModel table
│   ├── schemas/
│   │   ├── auth.py         # Auth request/response Pydantic schemas
│   │   └── task.py         # Task request/response Pydantic schemas
│   ├── routers/
│   │   ├── auth.py         # /api/auth/* routes
│   │   └── tasks.py        # /api/{user_id}/tasks/* routes
│   └── services/
│       ├── auth_service.py # Auth business logic
│       └── task_service.py # Task CRUD business logic
├── migrations/
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 001_initial_schema.py
├── tests/
│   ├── test_auth.py
│   └── test_tasks.py
├── alembic.ini
├── requirements.txt
└── .env.example
```

---

## Running Tests

```bash
pytest tests/ -v
```

---

## Common Issues

**`connection refused` on startup**: Check `NEON_DB_URL` is correct and the database is reachable. Neon free-tier databases may pause — trigger a wake-up by visiting the Neon console.

**`CORS error` in browser**: Ensure `ALLOWED_ORIGINS` includes the exact origin of the frontend (e.g., `http://localhost:3000`, no trailing slash).

**`401 on task requests`**: The session token may have expired. Sign out and sign back in via the frontend.

**`alembic: no such table`**: Run `alembic upgrade head` before starting the server.

---

## API Documentation

Once the server is running:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json
