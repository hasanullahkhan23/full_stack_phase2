# Data Model: FastAPI Todo Backend

**Branch**: `001-fastapi-todo-backend` | **Date**: 2026-03-06

---

## Overview

Three tables in Neon PostgreSQL:
- `user` — account holders
- `session` — Better Auth-compatible session tokens
- `task` — user-owned to-do items

All tables use UUID primary keys. All timestamps are UTC, stored as `TIMESTAMP WITH TIME ZONE`.

---

## Entity: User

Represents a registered account holder. Owned by the `user` table.

### Fields

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `VARCHAR(36)` | PK, NOT NULL | UUID v4 string |
| `name` | `VARCHAR(255)` | NOT NULL | Display name |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | Stored lowercase |
| `email_verified` | `BOOLEAN` | NOT NULL, DEFAULT false | Better Auth compat field |
| `hashed_password` | `VARCHAR(255)` | NOT NULL | bcrypt hash (never returned in responses) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT NOW() | UTC |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT NOW() | UTC; updated on every write |

### Indexes

- `PRIMARY KEY (id)`
- `UNIQUE INDEX idx_user_email ON user (email)`

### Validation Rules

- `email`: must be valid RFC 5322 format; normalized to lowercase before storage
- `name`: 2–255 characters
- `password` (before hashing): 8–128 characters
- `email` uniqueness enforced at DB level (unique index) and application level (409 Conflict on duplicate)

---

## Entity: Session

Represents an active user session. Created on sign-in/sign-up. Deleted on sign-out or expiry.

### Fields

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `VARCHAR(36)` | PK, NOT NULL | UUID v4 string |
| `user_id` | `VARCHAR(36)` | NOT NULL, FK → user.id | Cascade delete |
| `token` | `VARCHAR(255)` | NOT NULL, UNIQUE | 32-byte URL-safe random string; used as Bearer token |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | Default: NOW() + 30 days |
| `ip_address` | `VARCHAR(45)` | NULLABLE | Optional; Better Auth compat field |
| `user_agent` | `TEXT` | NULLABLE | Optional; Better Auth compat field |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT NOW() | UTC |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT NOW() | UTC |

### Indexes

- `PRIMARY KEY (id)`
- `UNIQUE INDEX idx_session_token ON session (token)`
- `INDEX idx_session_user_id ON session (user_id)`

### Lifecycle

1. Created: on successful sign-in or sign-up
2. Validated: on every authenticated request (token lookup + expiry check)
3. Deleted: on sign-out, or cleaned up when `expires_at < NOW()`

### Better Auth Protocol Compatibility

The `get-session` endpoint returns this shape, which the frontend's `authClient.getSession()` expects:

```json
{
  "session": {
    "id": "<session.id>",
    "userId": "<session.user_id>",
    "token": "<session.token>",
    "expiresAt": "<session.expires_at ISO 8601>",
    "ipAddress": null,
    "userAgent": null,
    "createdAt": "<session.created_at ISO 8601>",
    "updatedAt": "<session.updated_at ISO 8601>"
  },
  "user": {
    "id": "<user.id>",
    "name": "<user.name>",
    "email": "<user.email>",
    "emailVerified": false,
    "createdAt": "<user.created_at ISO 8601>",
    "updatedAt": "<user.updated_at ISO 8601>"
  }
}
```

---

## Entity: Task

Represents a to-do item owned by a user.

### Fields

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `VARCHAR(36)` | PK, NOT NULL | UUID v4 string |
| `user_id` | `VARCHAR(36)` | NOT NULL, FK → user.id | Cascade delete |
| `title` | `VARCHAR(500)` | NOT NULL | 1–500 characters |
| `description` | `TEXT` | NULLABLE | Unrestricted length |
| `completed` | `BOOLEAN` | NOT NULL, DEFAULT false | Toggled via PATCH endpoint |
| `priority` | `VARCHAR(10)` | NOT NULL, DEFAULT 'medium' | Enum: 'low', 'medium', 'high' |
| `due_date` | `DATE` | NULLABLE | ISO 8601 date `YYYY-MM-DD`; past dates accepted |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT NOW() | UTC |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT NOW() | UTC; updated on every write |

### Indexes

- `PRIMARY KEY (id)`
- `INDEX idx_task_user_id ON task (user_id)` — all queries filter by user_id
- `INDEX idx_task_user_id_created_at ON task (user_id, created_at DESC)` — default sort order
- `INDEX idx_task_due_date ON task (due_date)` — sort by due date

### Validation Rules

- `title`: required, 1–500 characters, whitespace-only rejected
- `description`: optional; null stored as NULL (not empty string)
- `priority`: must be one of `'low'`, `'medium'`, `'high'`; defaults to `'medium'` on create
- `due_date`: optional; any date accepted (past dates valid for overdue tasks)
- `completed`: cannot be set via create/update endpoints; only via toggle endpoint

### Ownership Enforcement

Every query against `task` MUST include `WHERE user_id = :current_user_id`. The authenticated user's `user_id` (from session lookup) is always used — never the URL `{user_id}` parameter alone. The middleware verifies URL `{user_id}` == session `user_id` as an additional check.

---

## JSON API Response: Task

This is the exact shape the frontend expects (per `types/task.ts`):

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "a1b2c3d4-...",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": false,
  "due_date": "2026-03-15",
  "priority": "medium",
  "created_at": "2026-03-06T10:00:00Z",
  "updated_at": "2026-03-06T10:00:00Z"
}
```

**Notes on serialization**:
- `due_date`: serialized as `"YYYY-MM-DD"` (date-only string, not datetime)
- `description`: serialized as `null` when NULL, not omitted
- `created_at` / `updated_at`: serialized as ISO 8601 datetime with UTC timezone (`Z` suffix)

---

## Entity Relationships

```
user 1 ──── * session
user 1 ──── * task
```

- Deleting a user cascades to delete all their sessions and tasks.
- A session belongs to exactly one user.
- A task belongs to exactly one user.

---

## Migration Strategy

Using **Alembic** (SQLAlchemy's migration tool, compatible with SQLModel):

1. Initial migration creates all three tables: `user`, `session`, `task`
2. All migrations committed to `backend/migrations/versions/`
3. Migrations run automatically on startup in development; manually applied in production via `alembic upgrade head`
4. Rollback via `alembic downgrade -1`

### Migration Files

```
backend/
├── migrations/
│   ├── env.py          # Alembic env using SQLModel metadata
│   ├── script.py.mako
│   └── versions/
│       └── 001_initial_schema.py
└── alembic.ini
```

### Rollback Safety

- All migrations are reversible (downgrade functions provided)
- No destructive column changes without a multi-step migration (add → migrate → remove)
- Schema changes in `data-model.md` first, then migration generated

---

## Table Name Convention

SQLModel uses the class name lowercased as the table name by default. Explicit table names used for clarity:

| Class | Table Name |
|-------|-----------|
| `User` | `user` |
| `Session` | `session` |
| `Task` | `task` |
