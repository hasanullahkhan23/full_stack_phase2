# API Contract: Authentication

**Service**: FastAPI Todo Backend
**Base URL**: `http://localhost:8000`
**Prefix**: `/api/auth`
**Protocol**: Better Auth-compatible HTTP/JSON
**Date**: 2026-03-06

---

## Overview

The backend implements Better Auth's HTTP protocol natively. The `better-auth/client` library (running in the Next.js frontend) sends requests to these endpoints. The frontend must not be modified; this contract is derived by inspecting the frontend's auth client and page components.

All auth endpoints:
- Accept and return `Content-Type: application/json`
- Use `Set-Cookie: better-auth.session_token=<token>` for session persistence
- Return errors in FastAPI's default format: `{ "detail": "<message>" }`

---

## POST /api/auth/sign-up/email

Register a new user account and create a session.

### Request

```http
POST /api/auth/sign-up/email
Content-Type: application/json
```

```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "Jane Smith"
}
```

**Validation**:
- `email`: required, valid email format, unique
- `password`: required, 8–128 characters
- `name`: required, 2–255 characters

### Response — 200 OK

Sets cookie: `better-auth.session_token=<token>; HttpOnly; Path=/; SameSite=Lax`

```json
{
  "token": "abc123xyz...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jane Smith",
    "email": "user@example.com",
    "emailVerified": false,
    "createdAt": "2026-03-06T10:00:00Z",
    "updatedAt": "2026-03-06T10:00:00Z"
  }
}
```

### Response — 422 Unprocessable Entity (validation error)

```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "value is not a valid email address",
      "type": "value_error"
    }
  ]
}
```

### Response — 409 Conflict (duplicate email)

```json
{
  "detail": "An account with this email already exists."
}
```

---

## POST /api/auth/sign-in/email

Authenticate an existing user and create a session.

### Request

```http
POST /api/auth/sign-in/email
Content-Type: application/json
```

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Response — 200 OK

Sets cookie: `better-auth.session_token=<token>; HttpOnly; Path=/; SameSite=Lax`

```json
{
  "token": "abc123xyz...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jane Smith",
    "email": "user@example.com",
    "emailVerified": false,
    "createdAt": "2026-03-06T10:00:00Z",
    "updatedAt": "2026-03-06T10:00:00Z"
  }
}
```

### Response — 401 Unauthorized (invalid credentials)

```json
{
  "detail": "Invalid email or password."
}
```

**Note**: Never reveal which field (email or password) was wrong. Generic message only.

---

## GET /api/auth/get-session

Retrieve the current session and user for an authenticated caller.

Called by `authClient.getSession()` and `authClient.useSession()` in the frontend.

### Request

```http
GET /api/auth/get-session
Cookie: better-auth.session_token=<token>
```

### Response — 200 OK (active session)

```json
{
  "session": {
    "id": "sess-uuid-...",
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "token": "abc123xyz...",
    "expiresAt": "2026-04-05T10:00:00Z",
    "ipAddress": null,
    "userAgent": null,
    "createdAt": "2026-03-06T10:00:00Z",
    "updatedAt": "2026-03-06T10:00:00Z"
  },
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jane Smith",
    "email": "user@example.com",
    "emailVerified": false,
    "createdAt": "2026-03-06T10:00:00Z",
    "updatedAt": "2026-03-06T10:00:00Z"
  }
}
```

**Critical**: `session.token` must be the same token value the frontend later uses as the Bearer token for task API requests.

### Response — 200 OK (no session / expired)

```json
null
```

**Note**: Better Auth client expects `null` (not 401) when there is no active session. The frontend checks `sessionData?.user` to determine if logged in.

---

## POST /api/auth/sign-out

Invalidate the current session.

### Request

```http
POST /api/auth/sign-out
Cookie: better-auth.session_token=<token>
```

### Response — 200 OK

Clears cookie: `better-auth.session_token=; Expires=Thu, 01 Jan 1970 00:00:00 GMT`

```json
{
  "success": true
}
```

---

## Error Response Format

All auth errors follow FastAPI's standard format:

```json
{
  "detail": "<human-readable message>"
}
```

The frontend checks `result.error` (for sign-in/sign-up) and `result.error.message` (for sign-up).

---

## Cookie Specification

| Attribute | Value |
|-----------|-------|
| Name | `better-auth.session_token` |
| Value | 32-byte URL-safe random string |
| HttpOnly | Yes |
| Secure | No (dev), Yes (prod) |
| SameSite | `Lax` |
| Path | `/` |
| Max-Age | 30 days (2592000 seconds) |
