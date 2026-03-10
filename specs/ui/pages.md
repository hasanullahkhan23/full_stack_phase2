# UI Pages Specification

**Feature**: Frontend UI for Todo Web Application (Phase II)
**Branch**: `001-frontend-ui`
**Created**: 2026-03-05
**Status**: Draft

---

## Overview

This document defines the page-level structure, layout, and behavior for all screens in the Todo application frontend. Each page section covers: purpose, layout structure, components used, interaction behavior, and API integration points.

---

## Page 1: Login Page

**Route**: `/login`
**Access**: Public (unauthenticated only; redirect to dashboard if already logged in)

### Purpose

Allows registered users to authenticate and access their task dashboard.

### Layout Structure

```
┌──────────────────────────────┐
│         [App Logo/Name]      │  ← Centered header
├──────────────────────────────┤
│                              │
│  ┌────────────────────────┐  │
│  │   Email Field          │  │  ← Input component
│  ├────────────────────────┤  │
│  │   Password Field  [👁] │  │  ← Input + visibility toggle
│  ├────────────────────────┤  │
│  │   [Login Button]       │  │  ← Button (primary, full-width)
│  ├────────────────────────┤  │
│  │  Don't have an account?│  │
│  │  [Sign up]             │  │  ← Link to /signup
│  └────────────────────────┘  │
│                              │
└──────────────────────────────┘
```

- Vertically and horizontally centered card on a minimal background.
- No navigation bar; no sidebar.
- Card maximum width: ~400px, full-width on mobile.

### Components Used

- `Input` (email type, password type with visibility toggle)
- `Button` (primary, loading state)
- `Toast` (for authentication error feedback)

### Interaction Behavior

| Trigger | Action |
|---------|--------|
| User submits form | Validate both fields client-side; show inline errors if invalid |
| Submit with valid data | Disable button, show loading spinner on button |
| Auth success | Redirect to `/dashboard` |
| Auth failure | Show toast error; re-enable button; preserve email field value |
| Click password toggle | Toggle password field between `type="password"` and `type="text"` |
| Click signup link | Navigate to `/signup` |
| Unauthenticated access to `/dashboard` | Redirect to `/login` |

### Validation Rules

- Email: required, valid email format
- Password: required, minimum 1 character (server validates strength)

### API Integration Points

- `POST /auth/login` (via Better Auth client) — on form submit
- On success: session established; redirect to dashboard
- On failure: surface error message from response

---

## Page 2: Signup Page

**Route**: `/signup`
**Access**: Public (unauthenticated only; redirect to dashboard if already logged in)

### Purpose

Allows new visitors to create an account and begin using the application.

### Layout Structure

```
┌──────────────────────────────┐
│         [App Logo/Name]      │  ← Centered header
├──────────────────────────────┤
│                              │
│  ┌────────────────────────┐  │
│  │   Full Name Field      │  │  ← Input component
│  ├────────────────────────┤  │
│  │   Email Field          │  │
│  ├────────────────────────┤  │
│  │   Password Field  [👁] │  │  ← Input + visibility toggle
│  │   [Password strength]  │  │  ← Optional strength hint
│  ├────────────────────────┤  │
│  │   [Create Account Btn] │  │  ← Button (primary, full-width)
│  ├────────────────────────┤  │
│  │  Already have account? │  │
│  │  [Log in]              │  │  ← Link to /login
│  └────────────────────────┘  │
│                              │
└──────────────────────────────┘
```

### Components Used

- `Input` (text, email, password types)
- `Button` (primary, loading state)
- `Toast` (for server error feedback)

### Interaction Behavior

| Trigger | Action |
|---------|--------|
| User submits form | Validate all fields; show inline errors per field |
| Submit with valid data | Disable button, show loading state |
| Registration success | Redirect to `/dashboard`; session established |
| Email already in use | Show field-level or toast error; preserve other field values |
| Password too weak | Show inline hint beneath the password field |
| Click login link | Navigate to `/login` |

### Validation Rules

- Name: required, minimum 2 characters
- Email: required, valid email format
- Password: required, minimum 8 characters; optional strength indicator shown

### API Integration Points

- `POST /auth/signup` (via Better Auth client) — on form submit
- On success: session established; redirect to `/dashboard`
- On failure: surface server error message

---

## Page 3: Dashboard Page

**Route**: `/dashboard`
**Access**: Protected (authenticated users only)

### Purpose

The primary task management screen. Users view, create, edit, delete, filter, and sort their tasks from this single page.

### Layout Structure

```
┌──────────────────────────────────────────────────────┐
│  [App Title]              [User Name ▾] [Logout]      │  ← Navbar
├──────────────────────────────────────────────────────┤
│                                                      │
│  Tasks                            [+ Add Task]       │  ← Page header + action
│  ─────────────────────────────────────────────────  │
│  Filter: [All] [Active] [Completed]    Sort: [▾]     │  ← Filter bar
│  ─────────────────────────────────────────────────  │
│                                                      │
│  ┌──────────────────────────────────────────────┐   │
│  │ TaskCard                         [Edit][Del] │   │  ← Task item
│  └──────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────┐   │
│  │ TaskCard                         [Edit][Del] │   │
│  └──────────────────────────────────────────────┘   │
│  ...                                                 │
│                                                      │
│  [Empty state when no tasks match]                   │
│                                                      │
└──────────────────────────────────────────────────────┘
```

- Full-height layout with fixed top navbar.
- Main content area is scrollable.
- No sidebar required (optional enhancement).
- "Add Task" button opens the Add Task Modal.

### Components Used

- `Navbar` (app title, user menu, logout)
- `Button` (Add Task — primary)
- `Dropdown` (filter tabs or buttons; sort dropdown)
- `TaskList` (renders list of `TaskCard` components)
- `TaskCard` (individual task display)
- `Modal` (contains `TaskForm` for create/edit)
- `Toast` (operation feedback)
- Empty state UI (inline, no separate component required)

### Interaction Behavior

| Trigger | Action |
|---------|--------|
| Page load | Fetch all tasks for authenticated user; show loading skeleton while fetching |
| Tasks loaded | Render `TaskList`; apply active filter/sort state |
| No tasks exist | Show empty state with "Create your first task" CTA |
| Click "Add Task" | Open Add Task Modal pre-populated with empty form |
| Click task complete toggle | Optimistically update UI; call toggleComplete API; revert on error |
| Click "Edit" on a task | Open Edit Task Modal pre-populated with task data |
| Click "Delete" on a task | Show confirmation; on confirm, remove task and show success toast |
| Select filter | Immediately filter displayed tasks client-side (no re-fetch required) |
| Select sort | Immediately reorder displayed tasks client-side |
| Logout | End session; redirect to `/login` |
| Session expires | Redirect to `/login` with session-expired notification |

### API Integration Points

- `GET /api/{user_id}/tasks` — on page load to fetch all tasks
- `PATCH /api/{user_id}/tasks/{id}/complete` — on toggle complete
- `DELETE /api/{user_id}/tasks/{id}` — on delete confirm
- All calls via `/lib/api.ts` with JWT Authorization header

---

## Page 4: Add Task Modal

**Route**: No separate route; modal overlay on `/dashboard`
**Access**: Protected (opened from dashboard)

### Purpose

Allows the user to create a new task by filling in a form within a modal dialog.

### Layout Structure

```
┌──────────────────────────────┐
│  Add New Task           [✕]  │  ← Modal header + close button
├──────────────────────────────┤
│                              │
│  Title *                     │
│  [________________________]  │
│                              │
│  Description                 │
│  [________________________]  │
│  [________________________]  │
│                              │
│  Due Date                    │
│  [  Date Picker           ]  │
│                              │
│  Priority                    │
│  [Low ▾]                     │  ← Dropdown: Low / Medium / High
│                              │
├──────────────────────────────┤
│  [Cancel]        [Save Task] │  ← Footer actions
└──────────────────────────────┘
```

### Components Used

- `Modal` (wrapper)
- `TaskForm` (form body — shared with Edit)
- `Button` (Cancel — secondary; Save — primary with loading state)
- `Input`, `Dropdown`
- `Toast` (error feedback if save fails)

### Interaction Behavior

| Trigger | Action |
|---------|--------|
| Click Cancel or ✕ | Close modal; discard unsaved changes |
| Click Save with valid data | Disable button; show loading; call createTask API |
| Save success | Close modal; new task appears in list; show success toast |
| Save failure | Show error toast; modal stays open; preserve form data |
| Click Save with invalid data | Show inline validation errors; do not call API |

### API Integration Points

- `POST /api/{user_id}/tasks` — on form submit via `/lib/api.ts`

---

## Page 5: Edit Task Modal

**Route**: No separate route; modal overlay on `/dashboard`
**Access**: Protected (opened from a task card)

### Purpose

Allows the user to modify an existing task. The form is pre-populated with current task data.

### Layout Structure

Identical to Add Task Modal with the following differences:
- Header reads "Edit Task"
- All fields pre-populated with existing task values
- Save button reads "Save Changes"

### Components Used

Same as Add Task Modal (reuses `TaskForm`).

### Interaction Behavior

| Trigger | Action |
|---------|--------|
| Modal opens | All fields pre-filled with existing task data |
| Click Cancel or ✕ | Close modal; discard unsaved changes; task unchanged |
| Click Save Changes with valid data | Disable button; show loading; call updateTask API |
| Save success | Close modal; task card updates in list; show success toast |
| Save failure | Show error toast; modal stays open; form data preserved |

### API Integration Points

- `PUT /api/{user_id}/tasks/{id}` — on form submit via `/lib/api.ts`

---

## Routing & Navigation Summary

| Route | Access | Redirect Rules |
|-------|--------|----------------|
| `/login` | Public | → `/dashboard` if session active |
| `/signup` | Public | → `/dashboard` if session active |
| `/dashboard` | Protected | → `/login` if not authenticated |
| `/` (root) | Public | → `/login` or `/dashboard` depending on session |
