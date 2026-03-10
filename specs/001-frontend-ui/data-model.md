# Data Model: Frontend UI – Todo Web Application

**Branch**: `001-frontend-ui`
**Date**: 2026-03-05
**Phase**: 1 — Design & Contracts

---

## Overview

This document defines all TypeScript types used in the frontend. Types are divided into two files:
- `frontend/types/task.ts` — Task domain types
- `frontend/types/user.ts` — User and session types

Types match the backend schema defined in the project constitution and the component interfaces defined in `specs/ui/components.md`.

---

## `frontend/types/task.ts`

### `Priority`

```typescript
export type Priority = 'low' | 'medium' | 'high';
```

Enumeration of valid task priority levels. Maps to predefined values from the spec assumption (Low / Medium / High). Used in `Task`, `TaskFormValues`, and `Dropdown` options.

---

### `FilterType`

```typescript
export type FilterType = 'all' | 'active' | 'completed';
```

Represents the active filter state on the dashboard. `'active'` shows tasks where `completed === false`; `'completed'` shows tasks where `completed === true`; `'all'` shows everything.

---

### `SortType`

```typescript
export type SortType = 'due_date' | 'priority' | 'created_at';
```

Represents the active sort criterion on the dashboard. Tasks are always sorted ascending by the selected field (earliest date first; Low→Medium→High for priority).

---

### `Task`

```typescript
export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  completed: boolean;
  due_date: string | null;    // ISO 8601 date string: "YYYY-MM-DD"
  priority: Priority;
  created_at: string;         // ISO 8601 datetime: "YYYY-MM-DDTHH:mm:ssZ"
  updated_at: string;         // ISO 8601 datetime: "YYYY-MM-DDTHH:mm:ssZ"
}
```

**Source of truth**: Constitution `tasks` table schema (`id`, `user_id`, `title`, `description`, `completed`, `created_at`, `updated_at`) extended with `due_date` and `priority` as defined in the spec.

**Validation rules** (enforced at form level, not type level):
- `title`: required, non-whitespace, max 200 characters
- `description`: optional, max 1000 characters
- `due_date`: optional, ISO date string; warn-only if in the past
- `priority`: required (defaults to `'medium'` in form)
- `completed`: managed by `toggleComplete` only; not editable in `TaskForm`

---

### `TaskFormValues`

```typescript
export interface TaskFormValues {
  title: string;
  description: string;
  due_date: string;       // Empty string when not set (controlled input value)
  priority: Priority;
}
```

The controlled form state for both the Add Task and Edit Task modals. All fields are strings (matching HTML input values). `due_date` is empty string `""` when unset (not `null`) because HTML date inputs use empty strings.

**Default (empty form)**:
```typescript
const DEFAULT_TASK_FORM: TaskFormValues = {
  title: '',
  description: '',
  due_date: '',
  priority: 'medium',
};
```

---

### `TaskFormErrors`

```typescript
export interface TaskFormErrors {
  title?: string;
  description?: string;
  due_date?: string;
  priority?: string;
}
```

Per-field validation error messages. A field with no error is absent from the object (`undefined`). Passed to `TaskForm` component's `errors` prop. Displayed beneath each corresponding `Input` field.

---

### `CreateTaskPayload`

```typescript
export interface CreateTaskPayload {
  title: string;
  description: string | null;
  due_date: string | null;    // null when empty string in form
  priority: Priority;
}
```

The shape sent to `POST /api/{user_id}/tasks`. Transforms `TaskFormValues` by converting empty strings to `null`.

---

### `UpdateTaskPayload`

```typescript
export interface UpdateTaskPayload {
  title: string;
  description: string | null;
  due_date: string | null;
  priority: Priority;
}
```

Identical shape to `CreateTaskPayload`. Sent to `PUT /api/{user_id}/tasks/{id}`.

---

## `frontend/types/user.ts`

### `User`

```typescript
export interface User {
  id: string;
  name: string;
  email: string;
}
```

The authenticated user's identity. Returned by Better Auth session. `id` is used in all API calls as `{user_id}`. `name` and `email` are displayed in the `Navbar` user menu.

---

### `Session`

```typescript
export interface Session {
  user: User;
  token: string;         // JWT token — attached to API request headers
  expiresAt: string;     // ISO datetime — used to detect expiry
}
```

Represents the active authenticated session. `token` is read by `lib/api.ts` for the `Authorization` header. `expiresAt` can be checked to proactively redirect before a 401 is received.

> **Note**: Better Auth's `useSession()` hook returns a superset of this shape. These types represent the subset the frontend actively uses.

---

## State Shape — `use-tasks.ts`

The hook's internal state manages the complete task management view:

```typescript
interface TasksState {
  tasks: Task[];              // Raw task list from API (source of truth)
  loading: boolean;           // True during initial fetch
  error: string | null;       // Fetch or mutation error message
  filter: FilterType;         // Current filter selection
  sort: SortType;             // Current sort selection
}
```

`filteredTasks` is computed (not stored) by applying `filter` and `sort` to `tasks` on every render. This avoids state synchronization issues between the raw list and the derived view.

**Computation logic**:
```
filteredTasks = tasks
  |> filter by FilterType (all / active / completed)
  |> sort by SortType (due_date / priority / created_at)
```

---

## Entity Relationships

```
Session (Better Auth)
  └── User (id, name, email)
        └── Task[] (belongs_to user via user_id)
              └── TaskFormValues (transient, for create/edit forms)
```

- One `User` → Many `Tasks`
- One `Session` → One `User`
- `TaskFormValues` is a transient form state, not persisted directly
- `Filter/Sort State` is view-only; does not modify `Task` entities

---

## Dropdown Options (Constants)

Defined in `types/task.ts` for use in `TaskForm` and dashboard sort control:

```typescript
export const PRIORITY_OPTIONS = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
] as const;

export const SORT_OPTIONS = [
  { label: 'Due Date', value: 'due_date' },
  { label: 'Priority', value: 'priority' },
  { label: 'Date Created', value: 'created_at' },
] as const;

export const FILTER_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
] as const;
```
