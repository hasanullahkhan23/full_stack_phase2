# API Contract Reference: Frontend → Backend

**Branch**: `001-frontend-ui`
**Date**: 2026-03-05
**Phase**: 1 — Design & Contracts

---

## Overview

This document defines the complete API contract between the frontend (`lib/api.ts`) and the FastAPI backend. All endpoints are defined in the project constitution. This document specifies the exact request/response shapes as consumed by the frontend.

**Base URL**: `process.env.NEXT_PUBLIC_API_URL` (e.g., `http://localhost:8000`)
**Authentication**: Every request includes `Authorization: Bearer <token>`
**Content-Type**: `application/json` for all POST/PUT/PATCH requests

---

## Global Error Handling

All API functions in `lib/api.ts` apply this error handling strategy:

| HTTP Status | Frontend Behavior |
|-------------|-------------------|
| 200–299 | Parse JSON; return typed result |
| 401 Unauthorized | Call `authClient.signOut()`; redirect to `/login` |
| 400 Bad Request | Throw with `error.detail` from response body |
| 404 Not Found | Throw with `'Task not found'` |
| 422 Unprocessable Entity | Throw with `'Invalid data submitted'` |
| 500+ Server Error | Throw with `'Something went wrong. Please try again.'` |
| Network error | Throw with `'Network error. Check your connection.'` |

---

## Endpoint 1: Get All Tasks

**Function**: `getTasks(userId: string): Promise<Task[]>`

### Request

```
GET /api/{user_id}/tasks
Authorization: Bearer <token>
```

### Response — 200 OK

```json
[
  {
    "id": "uuid-string",
    "user_id": "uuid-string",
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "completed": false,
    "due_date": "2026-03-10",
    "priority": "medium",
    "created_at": "2026-03-05T12:00:00Z",
    "updated_at": "2026-03-05T12:00:00Z"
  }
]
```

### Response — 200 OK (empty)

```json
[]
```

### Error Responses

| Status | Condition |
|--------|-----------|
| 401 | Token missing or expired |

---

## Endpoint 2: Create Task

**Function**: `createTask(userId: string, data: CreateTaskPayload): Promise<Task>`

### Request

```
POST /api/{user_id}/tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "due_date": "2026-03-10",
  "priority": "medium"
}
```

**Field rules**:
- `title`: required string, 1–200 characters
- `description`: optional string or null, max 1000 characters
- `due_date`: optional ISO date string (`"YYYY-MM-DD"`) or null
- `priority`: required, one of `"low"` | `"medium"` | `"high"`

### Response — 201 Created

```json
{
  "id": "new-uuid",
  "user_id": "uuid-string",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": false,
  "due_date": "2026-03-10",
  "priority": "medium",
  "created_at": "2026-03-05T12:01:00Z",
  "updated_at": "2026-03-05T12:01:00Z"
}
```

### Error Responses

| Status | Condition |
|--------|-----------|
| 400 | Missing required field `title` |
| 401 | Token missing or expired |
| 422 | Invalid field value (e.g., unknown priority) |

---

## Endpoint 3: Update Task

**Function**: `updateTask(userId: string, id: string, data: UpdateTaskPayload): Promise<Task>`

### Request

```
PUT /api/{user_id}/tasks/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Buy groceries and fruit",
  "description": "Milk, eggs, bread, apples",
  "due_date": "2026-03-11",
  "priority": "high"
}
```

**Field rules**: Same as Create Task. All fields must be provided (full replace, not partial patch).

### Response — 200 OK

```json
{
  "id": "uuid-string",
  "user_id": "uuid-string",
  "title": "Buy groceries and fruit",
  "description": "Milk, eggs, bread, apples",
  "completed": false,
  "due_date": "2026-03-11",
  "priority": "high",
  "created_at": "2026-03-05T12:00:00Z",
  "updated_at": "2026-03-05T12:05:00Z"
}
```

### Error Responses

| Status | Condition |
|--------|-----------|
| 400 | Missing required field `title` |
| 401 | Token missing or expired |
| 404 | Task not found or does not belong to user |
| 422 | Invalid field value |

---

## Endpoint 4: Delete Task

**Function**: `deleteTask(userId: string, id: string): Promise<void>`

### Request

```
DELETE /api/{user_id}/tasks/{id}
Authorization: Bearer <token>
```

### Response — 204 No Content

_(empty body)_

### Error Responses

| Status | Condition |
|--------|-----------|
| 401 | Token missing or expired |
| 404 | Task not found or does not belong to user |

---

## Endpoint 5: Toggle Task Completion

**Function**: `toggleComplete(userId: string, id: string): Promise<Task>`

### Request

```
PATCH /api/{user_id}/tasks/{id}/complete
Authorization: Bearer <token>
```

_(No request body — backend toggles `completed` field)_

### Response — 200 OK

```json
{
  "id": "uuid-string",
  "user_id": "uuid-string",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": true,
  "due_date": "2026-03-10",
  "priority": "medium",
  "created_at": "2026-03-05T12:00:00Z",
  "updated_at": "2026-03-05T12:10:00Z"
}
```

### Error Responses

| Status | Condition |
|--------|-----------|
| 401 | Token missing or expired |
| 404 | Task not found or does not belong to user |

---

## Authentication Endpoints (Better Auth)

These are managed by the Better Auth client library — frontend does not call them directly via `lib/api.ts`. Better Auth's `createAuthClient()` wraps these automatically.

| Action | Method | Path (Better Auth convention) |
|--------|--------|-------------------------------|
| Sign in | POST | `/api/auth/sign-in/email` |
| Sign up | POST | `/api/auth/sign-up/email` |
| Sign out | POST | `/api/auth/sign-out` |
| Get session | GET | `/api/auth/get-session` |

> These paths follow Better Auth's default routing. Confirm backend `/api/auth/` prefix alignment during integration.

---

## `lib/api.ts` — Implementation Contract

```typescript
// Type signature reference for implementation

const BASE_URL = process.env.NEXT_PUBLIC_API_URL

async function getAuthHeader(): Promise<{ Authorization: string }> {
  // Retrieve token from Better Auth session
  // Return { Authorization: `Bearer ${token}` }
}

export async function getTasks(userId: string): Promise<Task[]>
export async function createTask(userId: string, data: CreateTaskPayload): Promise<Task>
export async function updateTask(userId: string, id: string, data: UpdateTaskPayload): Promise<Task>
export async function deleteTask(userId: string, id: string): Promise<void>
export async function toggleComplete(userId: string, id: string): Promise<Task>
```

All functions:
1. Call `getAuthHeader()` to get the JWT header
2. Make the `fetch` call with appropriate method, headers, and body
3. Check `response.ok`; if false, throw with appropriate message per error table above
4. Parse and return typed JSON (or void for DELETE)
