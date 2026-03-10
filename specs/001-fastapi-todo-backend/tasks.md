# Implementation Tasks: FastAPI Todo Backend

**Branch**: `001-fastapi-todo-backend` | **Date**: 2026-03-07
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)
**Command**: `/sp.tasks`

---

## Overview

Production-grade FastAPI backend for the existing Next.js Todo frontend. Implements Better Auth's HTTP session protocol natively in Python. All data persisted in Neon PostgreSQL via SQLModel (SQLAlchemy 2.0 + Pydantic). Zero frontend changes required.

**Implementation order**: Phases execute sequentially. Tasks within a phase execute sequentially unless marked parallel-safe.

---

## Phase 1 — Project Setup

### T001 — Initialize backend directory structure

**Description**: Create the `backend/` directory tree as defined in `plan.md`. Scaffold all package directories and empty `__init__.py` files. No logic yet — structure only.

**Files affected**:
- `backend/` (new directory)
- `backend/app/__init__.py`
- `backend/app/models/__init__.py`
- `backend/app/schemas/__init__.py`
- `backend/app/routers/__init__.py`
- `backend/app/services/__init__.py`
- `backend/migrations/versions/` (empty directory)
- `backend/tests/__init__.py`

**Acceptance**:
- [ ] All directories exist
- [ ] All `__init__.py` files present and empty
- [ ] No Python files contain logic yet

---

### T002 — Create requirements.txt

**Description**: Write `backend/requirements.txt` with all pinned dependencies from `plan.md`. Include both runtime and test dependencies.

**Files affected**:
- `backend/requirements.txt` (new)

**Content** (exact versions):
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

**Acceptance**:
- [ ] File exists at `backend/requirements.txt`
- [ ] All packages from plan are listed
- [ ] `pip install -r requirements.txt` completes without errors

---

### T003 — Create .env.example

**Description**: Write `backend/.env.example` documenting all required environment variables with placeholder values and inline comments. This is the developer onboarding artifact.

**Files affected**:
- `backend/.env.example` (new)

**Variables to document**:
- `DATABASE_URL` — Neon PostgreSQL async connection string (`postgresql+asyncpg://...`)
- `BETTER_AUTH_SECRET` — 32+ character random secret for session signing
- `ALLOWED_ORIGINS` — comma-separated allowed CORS origins (e.g., `http://localhost:3000`)
- `ENVIRONMENT` — `development` or `production`

**Acceptance**:
- [ ] All four variables present with descriptive comments
- [ ] No real secrets or credentials in the file
- [ ] File is committed to version control (not in `.gitignore`)

---

### T004 — Configure Alembic

**Description**: Initialize Alembic in `backend/` and configure `alembic.ini` and `migrations/env.py` to use SQLModel metadata and read `DATABASE_URL` from the environment (not hardcoded).

**Files affected**:
- `backend/alembic.ini` (new)
- `backend/migrations/env.py` (new)
- `backend/migrations/script.py.mako` (new)

**Key configuration**:
- `sqlalchemy.url` in `alembic.ini` set to placeholder; overridden in `env.py` via `os.environ`
- `env.py` imports `SQLModel.metadata` as `target_metadata`
- Async-compatible setup using `asyncpg`

**Acceptance**:
- [ ] `alembic.ini` exists with correct script location
- [ ] `migrations/env.py` imports SQLModel metadata
- [ ] `DATABASE_URL` read from environment, not hardcoded
- [ ] `alembic current` runs without import errors (after models are created)

---

## Phase 2 — Configuration & Environment

### T005 — Implement app/config.py

**Description**: Create `backend/app/config.py` using `pydantic-settings` to load and validate all environment variables. Export a singleton `settings` instance used throughout the app.

**Files affected**:
- `backend/app/config.py` (new)

**Settings fields**:
```python
class Settings(BaseSettings):
    DATABASE_URL: str           # postgresql+asyncpg://...
    BETTER_AUTH_SECRET: str     # min 32 chars
    ALLOWED_ORIGINS: list[str]  # parsed from comma-separated string
    ENVIRONMENT: str = "development"

    model_config = SettingsConfigDict(env_file=".env")
```

**Acceptance**:
- [ ] `Settings` class validates all required fields on startup
- [ ] `ALLOWED_ORIGINS` correctly parsed as list from comma-separated env string
- [ ] `from app.config import settings` works from any module
- [ ] App fails fast with clear error if required vars are missing

---

## Phase 3 — Database & Models

### T006 — Implement app/database.py

**Description**: Create `backend/app/database.py` with the async SQLModel engine, session factory, and `get_session` FastAPI dependency. All DB operations use `AsyncSession`.

**Files affected**:
- `backend/app/database.py` (new)

**Key components**:
```python
engine = create_async_engine(settings.DATABASE_URL, echo=False)

async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSession(engine) as session:
        yield session
```

**Acceptance**:
- [ ] `create_async_engine` configured with `asyncpg` driver
- [ ] `get_session` is an async generator dependency injectable via `Depends(get_session)`
- [ ] Sessions are properly closed after each request (context manager)
- [ ] `echo=False` in production; configurable for dev

---

### T007 — Implement app/models/user.py

**Description**: Create the `User` SQLModel table model per `data-model.md`. This is both the SQLAlchemy table definition and the Pydantic response model.

**Files affected**:
- `backend/app/models/user.py` (new)

**Schema** (per data-model.md):
```python
class User(SQLModel, table=True):
    __tablename__ = "user"
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    name: str = Field(max_length=255)
    email: str = Field(unique=True, index=True, max_length=255)
    email_verified: bool = Field(default=False)
    hashed_password: str = Field(max_length=255)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
```

**Acceptance**:
- [ ] `__tablename__ = "user"` explicitly set
- [ ] `email` has `unique=True` and `index=True`
- [ ] `hashed_password` field present (never returned in API responses — enforced in schemas)
- [ ] UUID v4 string generated as default `id`
- [ ] All timestamps default to UTC NOW()

---

### T008 — Implement app/models/session.py

**Description**: Create the `Session` SQLModel table model per `data-model.md`. Includes FK to `user.id` with cascade delete.

**Files affected**:
- `backend/app/models/session.py` (new)

**Schema** (per data-model.md):
```python
class Session(SQLModel, table=True):
    __tablename__ = "session"
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    token: str = Field(unique=True, index=True, max_length=255)
    expires_at: datetime
    ip_address: Optional[str] = Field(default=None, max_length=45)
    user_agent: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
```

**Acceptance**:
- [ ] `__tablename__ = "session"` explicitly set
- [ ] `token` has `unique=True` and `index=True`
- [ ] `user_id` FK references `user.id`
- [ ] `ip_address` and `user_agent` are nullable (Better Auth compat fields)
- [ ] `expires_at` has no default (set explicitly on creation to NOW() + 30 days)

---

### T009 — Implement app/models/task.py

**Description**: Create the `Task` SQLModel table model per `data-model.md`. Includes priority enum, nullable fields, and composite index.

**Files affected**:
- `backend/app/models/task.py` (new)

**Schema** (per data-model.md):
```python
class PriorityEnum(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"

class Task(SQLModel, table=True):
    __tablename__ = "task"
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    title: str = Field(max_length=500)
    description: Optional[str] = Field(default=None)
    completed: bool = Field(default=False)
    priority: PriorityEnum = Field(default=PriorityEnum.medium)
    due_date: Optional[date] = Field(default=None)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
```

**Acceptance**:
- [ ] `__tablename__ = "task"` explicitly set
- [ ] `PriorityEnum` with `low`, `medium`, `high` values
- [ ] `completed` defaults to `False`
- [ ] `description` and `due_date` are nullable
- [ ] Composite index `(user_id, created_at DESC)` defined via `__table_args__`

---

### T010 — Create Alembic initial migration

**Description**: Generate and write the initial Alembic migration that creates all three tables (`user`, `session`, `task`) with correct columns, constraints, and indexes per `data-model.md`.

**Files affected**:
- `backend/migrations/versions/001_initial_schema.py` (new)

**Tables created**:
1. `user` — with `idx_user_email` unique index
2. `session` — with `idx_session_token` unique index, `idx_session_user_id` index, FK to `user.id`
3. `task` — with `idx_task_user_id`, `idx_task_user_id_created_at`, `idx_task_due_date` indexes, FK to `user.id`

**Acceptance**:
- [ ] Migration has both `upgrade()` and `downgrade()` functions
- [ ] All indexes explicitly created (not just implied by columns)
- [ ] FK constraints include `ondelete="CASCADE"` for session and task → user
- [ ] `alembic upgrade head` applies cleanly against a fresh Neon DB
- [ ] `alembic downgrade -1` rolls back cleanly

---

## Phase 4 — Authentication System

### T011 — Implement app/schemas/auth.py

**Description**: Create Pydantic schemas for all auth request bodies and response shapes per `contracts/auth-contract.md`. These are input validation models only (not table models).

**Files affected**:
- `backend/app/schemas/auth.py` (new)

**Schemas to implement**:
```python
class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=2, max_length=255)

class SignInRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    emailVerified: bool         # camelCase — matches Better Auth contract
    createdAt: datetime         # camelCase — matches Better Auth contract
    updatedAt: datetime         # camelCase — matches Better Auth contract

    model_config = ConfigDict(populate_by_name=True)

class SessionResponse(BaseModel):
    id: str
    userId: str                 # camelCase
    token: str
    expiresAt: datetime         # camelCase
    ipAddress: Optional[str]    # camelCase
    userAgent: Optional[str]    # camelCase
    createdAt: datetime         # camelCase
    updatedAt: datetime         # camelCase

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

class GetSessionResponse(BaseModel):
    session: SessionResponse
    user: UserResponse
```

**Acceptance**:
- [ ] All field names match the contract exactly (camelCase where required)
- [ ] `hashed_password` is NEVER included in any response schema
- [ ] `SignUpRequest` validates email format via `EmailStr`
- [ ] `SignUpRequest` enforces 8-char minimum on password

---

### T012 — Implement app/services/auth_service.py

**Description**: Implement all authentication business logic: user creation with bcrypt hashing, credential verification, session creation with 30-day expiry, and session lookup by token.

**Files affected**:
- `backend/app/services/auth_service.py` (new)

**Functions to implement**:

```python
async def get_user_by_email(email: str, session: AsyncSession) -> Optional[User]
async def create_user(name: str, email: str, password: str, session: AsyncSession) -> User
async def authenticate_user(email: str, password: str, session: AsyncSession) -> Optional[User]
async def create_session(user_id: str, session: AsyncSession) -> Session
async def get_session_by_token(token: str, session: AsyncSession) -> Optional[Session]
async def delete_session(token: str, session: AsyncSession) -> None
```

**Implementation notes**:
- `create_user`: normalize email to lowercase; hash password with `passlib.context.CryptContext(schemes=["bcrypt"], deprecated="auto")`, work factor 12
- `authenticate_user`: look up user by email, verify hash; return `None` on any failure (never reveal which field failed)
- `create_session`: generate token with `secrets.token_urlsafe(32)`; set `expires_at = datetime.now(UTC) + timedelta(days=30)`
- `get_session_by_token`: return `None` if token not found OR `expires_at < datetime.now(UTC)`

**Acceptance**:
- [ ] Passwords hashed with bcrypt, work factor 12
- [ ] Session tokens are 32-byte URL-safe random strings
- [ ] Expired sessions return `None` (treated as not found)
- [ ] Email normalized to lowercase before all DB operations
- [ ] No plain-text passwords ever written to DB or logs

---

### T013 — Implement app/routers/auth.py

**Description**: Implement the four Better Auth-compatible HTTP endpoints per `contracts/auth-contract.md`. Endpoints set/clear the `better-auth.session_token` cookie and return exact JSON shapes the frontend expects.

**Files affected**:
- `backend/app/routers/auth.py` (new)

**Endpoints**:

1. `POST /api/auth/sign-up/email`
   - Validate `SignUpRequest`
   - Check for duplicate email → 409 if exists
   - Call `create_user` → `create_session`
   - Set cookie `better-auth.session_token`; return `AuthResponse`

2. `POST /api/auth/sign-in/email`
   - Validate `SignInRequest`
   - Call `authenticate_user` → 401 with generic message if `None`
   - Call `create_session`
   - Set cookie; return `AuthResponse`

3. `GET /api/auth/get-session`
   - Read `better-auth.session_token` from cookie
   - If missing/invalid/expired → return `null` (200, not 401)
   - Return `GetSessionResponse`

4. `POST /api/auth/sign-out`
   - Read cookie; call `delete_session`
   - Clear cookie (set `Expires` to epoch)
   - Return `{ "success": true }`

**Cookie specification**:
- `HttpOnly=True`, `samesite="lax"`, `path="/"`
- `max_age=2592000` (30 days) on set; `expires=0` on clear
- `secure=True` only when `ENVIRONMENT == "production"`

**Acceptance**:
- [ ] Sign-up returns 200 with `{ token, user }` and sets cookie
- [ ] Duplicate email returns 409 with `{ "detail": "An account with this email already exists." }`
- [ ] Sign-in returns 401 with `{ "detail": "Invalid email or password." }` for bad credentials
- [ ] Get-session returns `null` (not 401) when no valid session exists
- [ ] Sign-out clears cookie and returns `{ "success": true }`
- [ ] All camelCase field names match contract exactly

---

### T014 — Implement app/dependencies.py

**Description**: Implement the `get_current_user` FastAPI dependency that validates the Bearer token from the `Authorization` header, verifies session is active, and returns the authenticated `User`.

**Files affected**:
- `backend/app/dependencies.py` (new)

**Logic**:
```python
async def get_current_user(
    authorization: str = Header(None),
    session: AsyncSession = Depends(get_session)
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated.")
    token = authorization.removeprefix("Bearer ")
    db_session = await get_session_by_token(token, session)
    if not db_session:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    user = await session.get(User, db_session.user_id)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return user
```

**Acceptance**:
- [ ] Missing `Authorization` header → 401 `"Not authenticated."`
- [ ] Invalid or expired token → 401 `"Not authenticated."`
- [ ] Valid token → returns `User` object
- [ ] Uses `get_session_by_token` (which already handles expiry check)

---

## Phase 5 — Task Management API

### T015 — Implement app/schemas/task.py

**Description**: Create Pydantic schemas for task API request/response shapes per `contracts/tasks-contract.md`. Response schema must serialize `due_date` as `"YYYY-MM-DD"` string (not datetime).

**Files affected**:
- `backend/app/schemas/task.py` (new)

**Schemas**:
```python
class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: Optional[str] = None
    due_date: Optional[date] = None
    priority: PriorityEnum = PriorityEnum.medium

class TaskUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: Optional[str] = None
    due_date: Optional[date] = None
    priority: PriorityEnum

class TaskResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: Optional[str]
    completed: bool
    due_date: Optional[date]         # serialized as "YYYY-MM-DD"
    priority: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
```

**Serialization requirements**:
- `due_date`: must serialize as `"YYYY-MM-DD"` string (not ISO datetime)
- `created_at` / `updated_at`: must serialize as ISO 8601 with `Z` suffix
- `description`: must serialize as `null` when `None` (not omitted)

**Acceptance**:
- [ ] `TaskCreate.title` rejects empty string and strings > 500 chars
- [ ] `TaskResponse` serializes `due_date` as date-only string
- [ ] `TaskResponse.model_config` includes `from_attributes=True` for ORM mode
- [ ] No `completed` field in `TaskCreate` or `TaskUpdate` (set by server only)

---

### T016 — Implement app/services/task_service.py

**Description**: Implement all task CRUD business logic. All queries must filter by `user_id` from the authenticated session (never trust URL parameter alone).

**Files affected**:
- `backend/app/services/task_service.py` (new)

**Functions**:
```python
async def get_tasks(
    user_id: str,
    session: AsyncSession,
    completed: Optional[bool] = None,
    priority: Optional[str] = None
) -> list[Task]

async def get_task(task_id: str, user_id: str, session: AsyncSession) -> Optional[Task]

async def create_task(user_id: str, payload: TaskCreate, session: AsyncSession) -> Task

async def update_task(
    task_id: str, user_id: str, payload: TaskUpdate, session: AsyncSession
) -> Optional[Task]

async def delete_task(task_id: str, user_id: str, session: AsyncSession) -> bool

async def toggle_task(task_id: str, user_id: str, session: AsyncSession) -> Optional[Task]
```

**Implementation notes**:
- `get_tasks`: `SELECT * FROM task WHERE user_id = :uid ORDER BY created_at DESC`; apply optional `completed` and `priority` filters
- `get_task`: `SELECT * FROM task WHERE id = :id AND user_id = :uid`; return `None` if not found (caller raises 404)
- `create_task`: set `completed=False`, `id=uuid4()`, `created_at=updated_at=NOW()`; never accept `completed` from payload
- `update_task`: update only `title`, `description`, `due_date`, `priority`; set `updated_at=NOW()`
- `toggle_task`: flip `completed` boolean; set `updated_at=NOW()`
- All writes: `session.add(obj)` → `await session.commit()` → `await session.refresh(obj)`

**Acceptance**:
- [ ] All queries include `WHERE user_id = :user_id`
- [ ] `get_task` returns `None` when task belongs to a different user (not just when missing)
- [ ] `create_task` never sets `completed` from payload
- [ ] `toggle_task` correctly flips boolean (True→False, False→True)
- [ ] All mutations refresh the object after commit to return current DB state

---

### T017 — Implement app/routers/tasks.py

**Description**: Implement the five task endpoints per `contracts/tasks-contract.md`. All endpoints inject `get_current_user` and enforce that the URL `{user_id}` matches the authenticated user's ID.

**Files affected**:
- `backend/app/routers/tasks.py` (new)

**Endpoints**:

1. `GET /api/{user_id}/tasks` → 200 `list[TaskResponse]`
   - Verify URL `user_id` == `current_user.id` → 403 if mismatch
   - Accepts optional query params: `?completed=bool`, `?priority=str`
   - Call `get_tasks`; return array (empty array if no tasks)

2. `POST /api/{user_id}/tasks` → 201 `TaskResponse`
   - Verify URL `user_id` == `current_user.id` → 403
   - Call `create_task`; return 201

3. `PUT /api/{user_id}/tasks/{id}` → 200 `TaskResponse`
   - Verify URL `user_id` == `current_user.id` → 403
   - Call `update_task`; if `None` → 404 `"Task not found."`
   - Return updated task

4. `DELETE /api/{user_id}/tasks/{id}` → 204 No Content
   - Verify URL `user_id` == `current_user.id` → 403
   - Call `delete_task`; if `False` → 404 `"Task not found."`
   - Return 204 with empty body

5. `PATCH /api/{user_id}/tasks/{id}/complete` → 200 `TaskResponse`
   - Verify URL `user_id` == `current_user.id` → 403
   - Call `toggle_task`; if `None` → 404 `"Task not found."`
   - Return updated task

**Error messages** (exact strings, frontend reads `body.detail`):
- Unauthorized: `"Not authenticated."`
- Forbidden: `"Forbidden."`
- Not found: `"Task not found."`
- DB error: `"Service temporarily unavailable."`

**Acceptance**:
- [ ] URL `user_id` mismatch returns 403 `"Forbidden."` on all endpoints
- [ ] Non-existent task returns 404 `"Task not found."` on PUT/DELETE/PATCH
- [ ] POST returns HTTP 201 (not 200)
- [ ] DELETE returns HTTP 204 with empty body
- [ ] All endpoints require `Authorization: Bearer` (via `get_current_user` dependency)

---

## Phase 6 — Pagination & Filtering

### T018 — Add query parameter filtering to GET /api/{user_id}/tasks

**Description**: Extend `get_tasks` service and the GET tasks endpoint to support optional `?completed=` and `?priority=` query parameters. These filters are applied server-side when present.

**Files affected**:
- `backend/app/services/task_service.py` (modify T016 implementation)
- `backend/app/routers/tasks.py` (modify T017 implementation)

**Query parameters**:
- `?completed=true` or `?completed=false` — filter by completion boolean
- `?priority=low|medium|high` — filter by priority enum value

**Invalid values** (e.g., `?priority=urgent`): Pydantic validation returns 422 automatically.

**Implementation**:
```python
# router
@router.get("/{user_id}/tasks", response_model=list[TaskResponse])
async def list_tasks(
    user_id: str,
    completed: Optional[bool] = Query(None),
    priority: Optional[PriorityEnum] = Query(None),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    ...
```

**Acceptance**:
- [ ] `?completed=true` returns only completed tasks
- [ ] `?completed=false` returns only incomplete tasks
- [ ] `?priority=high` returns only high-priority tasks
- [ ] Combining both filters applies AND logic
- [ ] No query params returns all tasks (unfiltered)
- [ ] Invalid priority value returns 422

---

### T019 — Add pagination support to GET /api/{user_id}/tasks

**Description**: Add optional `?page=` and `?page_size=` query parameters to task listing. Default page=1, default page_size=20, max page_size=100. Spec FR-016.

**Files affected**:
- `backend/app/services/task_service.py` (modify)
- `backend/app/routers/tasks.py` (modify)
- `backend/app/schemas/task.py` (add `PaginatedTaskResponse`)

**Pagination schema**:
```python
class PaginatedTaskResponse(BaseModel):
    items: list[TaskResponse]
    total: int
    page: int
    page_size: int
    has_more: bool
```

**Note**: Frontend currently does not use pagination (fetches all tasks). Query params are additive — when neither `page` nor `page_size` is provided, endpoint returns flat array (existing behavior unchanged for frontend compatibility). When either param is provided, returns `PaginatedTaskResponse`.

**Validation**:
- `page` >= 1 (422 if negative/zero)
- `page_size` between 1 and 100 (422 if out of range)

**Acceptance**:
- [ ] Default behavior (no params) returns flat array — frontend unaffected
- [ ] `?page=1&page_size=10` returns `PaginatedTaskResponse` with correct `items`
- [ ] `has_more` is `true` when more pages exist
- [ ] `total` reflects count of matching tasks (after filters)
- [ ] `?page=0` returns 422 with guidance
- [ ] `?page_size=200` returns 422 (exceeds max of 100)

---

## Phase 7 — Security & Validation

### T020 — Implement CORS middleware

**Description**: Add `CORSMiddleware` to the FastAPI app with settings read from `ALLOWED_ORIGINS` env var. `allow_credentials=True` is required for cookie-based auth.

**Files affected**:
- `backend/app/main.py` (applied in T021, specified here)

**Configuration**:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,   # required for cookie auth
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Acceptance**:
- [ ] `OPTIONS` preflight requests return correct CORS headers
- [ ] Requests from `ALLOWED_ORIGINS` values succeed
- [ ] `allow_credentials=True` present (required for `Set-Cookie` to work cross-origin)
- [ ] Origins not in `ALLOWED_ORIGINS` are rejected

---

### T021 — Implement global exception handlers

**Description**: Add global exception handlers to `main.py` to catch database errors and unhandled exceptions. Return structured `{ "detail": "..." }` responses. Never expose internal error details.

**Files affected**:
- `backend/app/main.py` (applied in T022)

**Handlers**:
```python
@app.exception_handler(Exception)
async def generic_exception_handler(request, exc):
    # Log internally; return 503 for DB errors, 500 for others
    return JSONResponse(
        status_code=503,
        content={"detail": "Service temporarily unavailable."}
    )
```

**Acceptance**:
- [ ] DB connection errors return 503 `"Service temporarily unavailable."`
- [ ] No internal stack traces or DB error messages exposed in responses
- [ ] 422 Pydantic validation errors pass through unchanged (FastAPI default)
- [ ] HTTP exceptions (401, 403, 404, 409) pass through unchanged

---

### T022 — Implement app/main.py (app factory)

**Description**: Create the FastAPI application factory. Mount all routers, apply CORS middleware (T020), apply exception handlers (T021), add health check endpoint, configure API docs.

**Files affected**:
- `backend/app/main.py` (new)

**Structure**:
```python
app = FastAPI(
    title="Todo API",
    description="FastAPI backend for the Todo application",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Middleware (order matters: CORS before routers)
app.add_middleware(CORSMiddleware, ...)

# Exception handlers
app.add_exception_handler(...)

# Routers
app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
app.include_router(tasks_router, prefix="/api", tags=["Tasks"])

# Health check
@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok"}
```

**Acceptance**:
- [ ] `GET /health` returns `{ "status": "ok" }` with 200
- [ ] Auth routes accessible at `/api/auth/...`
- [ ] Task routes accessible at `/api/{user_id}/tasks/...`
- [ ] `/docs` serves Swagger UI
- [ ] `/redoc` serves ReDoc
- [ ] CORS middleware applied before router mounts

---

### T023 — Enforce ownership and input validation

**Description**: Audit all task endpoints and service functions to confirm ownership is enforced. Verify no endpoint can be reached without authentication. Confirm Pydantic validation fires on all inputs.

**Files affected**:
- `backend/app/routers/tasks.py` (review and patch if needed)
- `backend/app/services/task_service.py` (review)

**Checklist** (review, not new code unless gaps found):
- [ ] Every task service function includes `WHERE user_id = :authenticated_user_id` — never URL `user_id` alone
- [ ] URL `user_id` vs session `user_id` mismatch → 403 on every endpoint
- [ ] Tasks belonging to other users return 404 (not 403) to prevent enumeration
- [ ] All request bodies pass through Pydantic models (no raw dict access)
- [ ] `title` whitespace-only rejected by `min_length=1` with `str.strip()` validator

**Acceptance**:
- [ ] User A cannot read User B's tasks (returns 404)
- [ ] User A cannot update/delete User B's tasks (returns 404)
- [ ] Unauthenticated requests to all task endpoints return 401
- [ ] `title=" "` (whitespace only) returns 422 validation error

---

## Phase 8 — Frontend Integration

### T024 — Verify API response contract compatibility

**Description**: Cross-check all API response shapes against the existing frontend's TypeScript types (`types/task.ts`, `types/user.ts`) and API client (`lib/api.ts`). Identify any field name or type mismatches. Apply fixes if any gaps exist.

**Files affected**:
- `backend/app/schemas/task.py` (patch if needed)
- `backend/app/schemas/auth.py` (patch if needed)

**Checks to perform**:

Task response vs `types/task.ts`:
- [ ] `id`: string UUID — matches
- [ ] `user_id`: snake_case string — matches
- [ ] `title`, `description`, `completed`, `priority` — types match
- [ ] `due_date`: `"YYYY-MM-DD"` string or `null` — verify serializer
- [ ] `created_at`, `updated_at`: ISO 8601 datetime with `Z` — verify serializer

Auth response vs frontend auth client expectations:
- [ ] Sign-up/sign-in: `{ token, user }` with camelCase user fields
- [ ] Get-session: `{ session: { userId, expiresAt, ... }, user: { ... } }` — all camelCase
- [ ] `null` (not 401) returned when no session

**Acceptance**:
- [ ] No TypeScript `any` workarounds needed in frontend
- [ ] `getTasks`, `createTask`, `updateTask`, `deleteTask`, `toggleComplete` in `lib/api.ts` work without modification
- [ ] `authClient.signUp`, `signIn`, `getSession`, `signOut` work without frontend changes

---

### T025 — Configure environment variables for local development

**Description**: Verify that the `.env.example` (T003) covers all variables needed for both the backend and frontend to communicate locally. Document the `NEXT_PUBLIC_API_URL` required in the frontend's `.env.local`.

**Files affected**:
- `backend/.env.example` (review/update from T003)
- `specs/001-fastapi-todo-backend/quickstart.md` (already exists — verify it references these)

**Variables to confirm**:

Backend (`backend/.env`):
- `DATABASE_URL=postgresql+asyncpg://<user>:<pass>@<host>/<db>`
- `BETTER_AUTH_SECRET=<32-char-random-string>`
- `ALLOWED_ORIGINS=http://localhost:3000`
- `ENVIRONMENT=development`

Frontend (already-existing `frontend/.env.local`):
- `NEXT_PUBLIC_API_URL=http://localhost:8000` — confirm this matches plan

**Acceptance**:
- [ ] `backend/.env.example` has all four backend variables with comments
- [ ] Quickstart docs reference both `.env` files
- [ ] Backend CORS config allows `http://localhost:3000` in development

---

## Phase 9 — Testing

### T026 — Implement tests/conftest.py

**Description**: Create pytest fixtures for the test suite: in-memory/test database setup, async test client factory, and helper fixtures for creating test users and sessions.

**Files affected**:
- `backend/tests/conftest.py` (new)

**Fixtures**:
```python
@pytest.fixture
async def db_session() -> AsyncSession:
    # Create test DB, apply migrations, yield session, teardown

@pytest.fixture
async def client(db_session) -> AsyncClient:
    # Override get_session dependency with test session
    # Yield httpx.AsyncClient with app

@pytest.fixture
async def test_user(db_session) -> User:
    # Create a user via auth_service.create_user

@pytest.fixture
async def auth_headers(client, test_user, db_session) -> dict:
    # Create session, return {"Authorization": "Bearer <token>"}
```

**Configuration**:
- `pytest.ini` or `pyproject.toml`: `asyncio_mode = "auto"`
- Use SQLite in-memory OR a separate Neon test schema (prefer SQLite for speed)
- Override `get_session` via FastAPI's `app.dependency_overrides`

**Acceptance**:
- [ ] `pytest tests/` runs without import errors
- [ ] `client` fixture provides working `AsyncClient` against the app
- [ ] `auth_headers` fixture returns valid Bearer token headers
- [ ] Tests are isolated — no state leaks between test functions

---

### T027 — Implement tests/test_auth.py

**Description**: Implement all authentication acceptance test cases from `spec.md`. Each acceptance scenario maps to one or more test functions.

**Files affected**:
- `backend/tests/test_auth.py` (new)

**Test cases** (per spec acceptance scenarios):

```python
# Scenario 1: Successful registration
async def test_sign_up_success(client)

# Scenario 1: Registration returns token + user
async def test_sign_up_returns_token_and_user(client)

# Scenario 2: Successful login
async def test_sign_in_success(client)

# Scenario 2: Login returns token + cookie
async def test_sign_in_sets_cookie(client)

# Scenario 3: Sign out invalidates session
async def test_sign_out_invalidates_session(client)

# Scenario 4: Unauthenticated access rejected
async def test_protected_endpoint_requires_auth(client)

# Scenario 5: Duplicate email rejected
async def test_sign_up_duplicate_email_returns_409(client)

# Scenario 6: Invalid email format rejected
async def test_sign_up_invalid_email_returns_422(client)

# Scenario 6: Short password rejected
async def test_sign_up_short_password_returns_422(client)

# Edge case: Expired/tampered token rejected
async def test_invalid_token_returns_401(client)

# get-session returns null when no session
async def test_get_session_no_cookie_returns_null(client)

# get-session returns session data when valid
async def test_get_session_returns_session_and_user(client)
```

**Acceptance**:
- [ ] All 12 test cases pass
- [ ] Response shapes verified against contract (not just status codes)
- [ ] Cookie presence verified where applicable

---

### T028 — Implement tests/test_tasks.py

**Description**: Implement all task management acceptance test cases from `spec.md`. Covers full CRUD, toggle, ownership enforcement, and filtering.

**Files affected**:
- `backend/tests/test_tasks.py` (new)

**Test cases** (per spec acceptance scenarios):

```python
# Scenario 1: Create task
async def test_create_task_success(client, auth_headers)
async def test_create_task_returns_correct_shape(client, auth_headers)
async def test_create_task_sets_completed_false(client, auth_headers)

# Scenario 2: List tasks — own tasks only
async def test_list_tasks_returns_own_tasks_only(client, auth_headers)

# Scenario 3: Get single task
async def test_get_task_by_id(client, auth_headers)
async def test_get_other_users_task_returns_404(client, auth_headers)

# Scenario 4: Update task
async def test_update_task_success(client, auth_headers)
async def test_update_task_updates_updated_at(client, auth_headers)

# Scenario 5: Toggle completion
async def test_toggle_task_marks_complete(client, auth_headers)
async def test_toggle_task_marks_incomplete(client, auth_headers)

# Scenario 6: Delete task
async def test_delete_task_success(client, auth_headers)
async def test_delete_task_returns_404_after_deletion(client, auth_headers)

# Scenario 7: Ownership enforcement
async def test_cannot_update_other_users_task(client, auth_headers)
async def test_cannot_delete_other_users_task(client, auth_headers)
async def test_cannot_toggle_other_users_task(client, auth_headers)

# Edge cases
async def test_create_task_empty_title_returns_422(client, auth_headers)
async def test_list_tasks_filter_by_completed(client, auth_headers)
async def test_list_tasks_filter_by_priority(client, auth_headers)
async def test_pagination_returns_correct_page(client, auth_headers)
async def test_unauthenticated_task_request_returns_401(client)
async def test_wrong_user_id_in_url_returns_403(client, auth_headers)
```

**Acceptance**:
- [ ] All test cases pass
- [ ] Ownership tests use two separate test users (user A cannot access user B's tasks)
- [ ] Filter tests verify response contains only matching tasks
- [ ] Pagination test verifies `has_more` and `total` fields

---

## Phase 10 — Documentation

### T029 — Verify /docs and /redoc are operational

**Description**: Confirm that FastAPI's auto-generated interactive API documentation is served correctly. All endpoints must appear in Swagger UI with accurate request/response schemas.

**Files affected**:
- `backend/app/main.py` (review only)
- All router files (ensure `summary`, `description`, `response_model` are set)

**Documentation requirements** (per FR-022, SC-010):
- All endpoints discoverable and testable from `/docs`
- Request body schemas shown (Pydantic models)
- Response schemas shown (`response_model` set on all endpoints)
- Error responses documented (via `responses=` parameter)

**Endpoint metadata to add**:
```python
@router.post(
    "/sign-up/email",
    response_model=AuthResponse,
    summary="Register a new user",
    responses={409: {"description": "Email already exists"}}
)
```

**Acceptance**:
- [ ] `GET /docs` returns 200 with Swagger UI
- [ ] `GET /redoc` returns 200 with ReDoc UI
- [ ] All 9 endpoints visible in docs (4 auth + 5 task)
- [ ] Request/response schemas correctly displayed for all endpoints
- [ ] Auth endpoints show cookie requirements in docs

---

### T030 — Finalize quickstart.md and developer setup docs

**Description**: Review `specs/001-fastapi-todo-backend/quickstart.md` (already generated). Verify all steps are accurate against the implemented file structure and dependency list. Ensure a new developer can follow it without external help.

**Files affected**:
- `specs/001-fastapi-todo-backend/quickstart.md` (review and patch)

**Sections to verify**:
1. Prerequisites (Python 3.11+, Neon DB account)
2. Clone and setup (`git clone`, `pip install -r requirements.txt`)
3. Environment configuration (copy `.env.example` → `.env`, fill values)
4. Database migration (`alembic upgrade head`)
5. Start server (`uvicorn app.main:app --reload`)
6. Run tests (`pytest tests/ -v`)
7. Access docs (`http://localhost:8000/docs`)

**Acceptance**:
- [ ] All file paths in quickstart match actual implemented structure
- [ ] New developer setup completes in under 15 minutes (SC-009)
- [ ] `.env.example` referenced correctly
- [ ] Migration command is correct and runnable
- [ ] Start command is correct (`uvicorn app.main:app --reload --port 8000`)

---

## Task Summary

| ID | Title | Phase | Deps |
|----|-------|-------|------|
| T001 | Initialize backend directory structure | Project Setup | — |
| T002 | Create requirements.txt | Project Setup | T001 |
| T003 | Create .env.example | Project Setup | T001 |
| T004 | Configure Alembic | Project Setup | T001 |
| T005 | Implement app/config.py | Config & Env | T001, T002 |
| T006 | Implement app/database.py | Database | T005 |
| T007 | Implement app/models/user.py | Database | T006 |
| T008 | Implement app/models/session.py | Database | T007 |
| T009 | Implement app/models/task.py | Database | T007 |
| T010 | Create Alembic initial migration | Database | T004, T007, T008, T009 |
| T011 | Implement app/schemas/auth.py | Auth | T007, T008 |
| T012 | Implement app/services/auth_service.py | Auth | T011 |
| T013 | Implement app/routers/auth.py | Auth | T012 |
| T014 | Implement app/dependencies.py | Auth | T012 |
| T015 | Implement app/schemas/task.py | Tasks | T009 |
| T016 | Implement app/services/task_service.py | Tasks | T015 |
| T017 | Implement app/routers/tasks.py | Tasks | T014, T016 |
| T018 | Add query parameter filtering | Pagination | T016, T017 |
| T019 | Add pagination support | Pagination | T018 |
| T020 | Implement CORS middleware | Security | T005 |
| T021 | Implement global exception handlers | Security | — |
| T022 | Implement app/main.py | Security | T013, T017, T020, T021 |
| T023 | Enforce ownership and input validation | Security | T017 |
| T024 | Verify API response contract compatibility | Frontend Integration | T022 |
| T025 | Configure environment variables | Frontend Integration | T003 |
| T026 | Implement tests/conftest.py | Testing | T022 |
| T027 | Implement tests/test_auth.py | Testing | T026 |
| T028 | Implement tests/test_tasks.py | Testing | T026, T027 |
| T029 | Verify /docs and /redoc | Documentation | T022 |
| T030 | Finalize quickstart.md | Documentation | T022 |

**Total tasks**: 30
**Critical path**: T001 → T005 → T006 → T007 → T010 → T012 → T013 → T014 → T016 → T017 → T022 → T026 → T027 → T028

---

## Acceptance Checklist (End-to-End)

Before marking implementation complete, verify all spec success criteria:

- [ ] **SC-001**: Registration completes in < 5s under normal load
- [ ] **SC-002**: Login completes in < 3s under normal load
- [ ] **SC-003**: Task list (≤20 tasks) returns in < 2s
- [ ] **SC-004**: Create/update/toggle/delete complete in < 2s
- [ ] **SC-005**: 100% of ownership violations rejected
- [ ] **SC-006**: 100 concurrent users handled without errors
- [ ] **SC-007**: 100% of protected endpoints reject unauthenticated requests
- [ ] **SC-008**: All frontend features work without frontend code changes
- [ ] **SC-009**: New developer setup in < 15 minutes
- [ ] **SC-010**: All endpoints testable via `/docs`
