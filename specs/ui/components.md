# UI Components Specification

**Feature**: Frontend UI for Todo Web Application (Phase II)
**Branch**: `001-frontend-ui`
**Created**: 2026-03-05
**Status**: Draft

---

## Overview

This document defines all reusable UI components for the Todo application frontend. Each component entry covers: responsibility, props/interface, variants/states, interaction behavior, and API integration (where applicable).

Components are organized from atomic (smallest, no dependencies) to composite (assembled from other components).

---

## Atomic Components

### Component: `Button`

**Responsibility**: Renders a clickable action element. Supports multiple visual variants and a loading state that prevents double-submission.

**Variants**

| Variant | Usage |
|---------|-------|
| `primary` | Main call-to-action (Save, Login, Create Account) |
| `secondary` | Supporting actions (Cancel) |
| `danger` | Destructive actions (Delete) |
| `ghost` | Low-emphasis actions (icon-only buttons, toggles) |

**States**

| State | Visual Behavior |
|-------|----------------|
| Default | Variant color, hover effect |
| Hover | Slight brightness change, cursor pointer |
| Focus | Visible focus ring (keyboard accessible) |
| Disabled | Reduced opacity, cursor not-allowed, no hover effect |
| Loading | Spinner replaces or accompanies label; element disabled |

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `variant` | `primary \| secondary \| danger \| ghost` | No (default: `primary`) | Visual style |
| `loading` | `boolean` | No | Shows spinner; disables interaction |
| `disabled` | `boolean` | No | Prevents interaction |
| `type` | `button \| submit \| reset` | No (default: `button`) | HTML button type |
| `onClick` | `function` | No | Click handler |
| `children` | `ReactNode` | Yes | Button label or content |
| `fullWidth` | `boolean` | No | Expands to container width |

**Accessibility**: Must have visible focus ring; loading state must announce to screen readers.

---

### Component: `Input`

**Responsibility**: Renders a labeled form field with optional error display. Supports text, email, password, date, and textarea variants.

**Variants**

| Variant | Usage |
|---------|-------|
| `text` | Name field, task title |
| `email` | Email address |
| `password` | Password field (with optional visibility toggle) |
| `date` | Due date picker |
| `textarea` | Task description (multi-line) |

**States**

| State | Visual Behavior |
|-------|----------------|
| Default | Border, placeholder, label |
| Focus | Highlighted border color |
| Error | Error-colored border, error message below field |
| Disabled | Muted background, no interaction |
| Loading | Read-only appearance during form submission |

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `label` | `string` | Yes | Field label text |
| `type` | `string` | No (default: `text`) | Input type |
| `placeholder` | `string` | No | Placeholder text |
| `value` | `string` | Yes | Controlled value |
| `onChange` | `function` | Yes | Change handler |
| `error` | `string` | No | Inline error message (shown below field) |
| `required` | `boolean` | No | Marks field as required |
| `disabled` | `boolean` | No | Disables interaction |
| `showToggle` | `boolean` | No | For password: shows visibility toggle icon |

**Interaction Behavior**

- Password fields with `showToggle=true` render an eye icon button that toggles between masked and visible text.
- Error message appears beneath the field; field border changes color on error.
- Label always visible (not hidden on focus — avoids placeholder-as-label anti-pattern).

---

### Component: `Dropdown`

**Responsibility**: Renders a selectable list of options. Used for task priority selection and task list sort order.

**States**

| State | Visual Behavior |
|-------|----------------|
| Closed | Shows selected value with down-arrow indicator |
| Open | Shows option list below trigger |
| Hover (option) | Highlighted option background |
| Selected | Checkmark or bold text on active option |
| Disabled | Muted appearance, no interaction |

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `options` | `Array<{label, value}>` | Yes | List of selectable options |
| `value` | `string` | Yes | Currently selected value |
| `onChange` | `function` | Yes | Selection handler |
| `label` | `string` | No | Label shown above dropdown |
| `placeholder` | `string` | No | Text when no option selected |
| `disabled` | `boolean` | No | Disables interaction |

**Accessibility**: Must be keyboard navigable (arrow keys, Enter to select, Escape to close).

---

### Component: `Toast`

**Responsibility**: Displays transient feedback messages for operation results (success, error, info). Auto-dismisses after a set duration.

**Variants**

| Variant | Usage |
|---------|-------|
| `success` | Task created, task deleted, changes saved |
| `error` | Network failure, server error, auth failure |
| `info` | Informational messages (session expiry warning) |

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `message` | `string` | Yes | Message text to display |
| `variant` | `success \| error \| info` | No (default: `info`) | Visual style |
| `duration` | `number` | No (default: 4000ms) | Auto-dismiss duration in ms |
| `onDismiss` | `function` | No | Callback when dismissed |

**Behavior**

- Stacks vertically if multiple toasts are active.
- Position: top-right corner on desktop; top-center on mobile.
- Manual dismiss via close icon.
- Auto-dismisses after `duration` ms.

---

### Component: `Modal`

**Responsibility**: Renders a dialog overlay that blocks interaction with the page behind it. Used for Add Task and Edit Task forms.

**States**

| State | Visual Behavior |
|-------|----------------|
| Closed | Not rendered (or hidden) |
| Open | Backdrop overlay + centered dialog |

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `isOpen` | `boolean` | Yes | Controls visibility |
| `onClose` | `function` | Yes | Called on backdrop click or ✕ button |
| `title` | `string` | Yes | Modal header text |
| `children` | `ReactNode` | Yes | Modal body content |
| `footer` | `ReactNode` | No | Optional footer content (action buttons) |

**Interaction Behavior**

- Click on backdrop closes modal (calls `onClose`).
- Pressing Escape key closes modal.
- ✕ icon button in header closes modal.
- Body scroll is locked while modal is open.
- Focus is trapped inside modal when open (accessibility requirement).

---

## Composite Components

### Component: `TaskCard`

**Responsibility**: Displays a single task with its full details and action controls. Self-contained row for the task list.

**Layout Structure**

```
┌─────────────────────────────────────────────────────┐
│ [✓] Task Title                    [Priority Badge]   │
│     Task description (truncated if long)             │
│     Due: Jan 15, 2026                               │
│                                    [Edit] [Delete]   │
└─────────────────────────────────────────────────────┘
```

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `task` | `Task` | Yes | Task data object |
| `onToggleComplete` | `function` | Yes | Called with task id on toggle click |
| `onEdit` | `function` | Yes | Called with task id to open Edit modal |
| `onDelete` | `function` | Yes | Called with task id after delete confirm |

**Task Data Shape**

| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Unique task identifier |
| `title` | `string` | Task title |
| `description` | `string \| null` | Optional task description |
| `due_date` | `string \| null` | ISO date string or null |
| `priority` | `low \| medium \| high` | Task priority level |
| `completed` | `boolean` | Completion status |
| `created_at` | `string` | ISO datetime string |
| `updated_at` | `string` | ISO datetime string |

**Interaction Behavior**

| Trigger | Action |
|---------|--------|
| Click complete checkbox/toggle | Call `onToggleComplete(task.id)`; visual state updates immediately (optimistic) |
| Click Edit button | Call `onEdit(task.id)`; opens Edit Task Modal |
| Click Delete button | Show inline confirmation prompt or modal; on confirm, call `onDelete(task.id)` |
| Completed task | Title renders with strikethrough; card visually muted |
| High priority task | Priority badge renders in accent color |

**Visual States**

- Active task: Full opacity, normal title styling
- Completed task: Reduced opacity, title has strikethrough
- Priority badge colors: Low → muted; Medium → amber; High → red

---

### Component: `TaskList`

**Responsibility**: Renders an ordered list of `TaskCard` components. Handles the empty state when no tasks are present.

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `tasks` | `Task[]` | Yes | Array of task objects to render |
| `onToggleComplete` | `function` | Yes | Forwarded to each `TaskCard` |
| `onEdit` | `function` | Yes | Forwarded to each `TaskCard` |
| `onDelete` | `function` | Yes | Forwarded to each `TaskCard` |
| `emptyMessage` | `string` | No | Custom empty state message |
| `loading` | `boolean` | No | When true, renders skeleton placeholders |

**Behavior**

- When `loading=true`: renders 3 skeleton card placeholders instead of task cards.
- When `tasks.length === 0` and not loading: renders empty state UI with message and optional CTA.
- Renders tasks in the order received (sorting is handled by the parent Dashboard page).

---

### Component: `TaskForm`

**Responsibility**: Renders the task creation/editing form fields. Used inside both the Add Task Modal and Edit Task Modal. Stateless — all values and handlers are passed as props.

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `values` | `TaskFormValues` | Yes | Current form field values |
| `errors` | `TaskFormErrors` | No | Validation errors per field |
| `onChange` | `function` | Yes | Called with field name and new value |
| `disabled` | `boolean` | No | Disables all fields (during submission) |

**Form Fields**

| Field | Input Type | Required | Validation |
|-------|-----------|----------|------------|
| Title | `Input (text)` | Yes | Non-empty, non-whitespace; max 200 chars |
| Description | `Input (textarea)` | No | Max 1000 chars |
| Due Date | `Input (date)` | No | Must not be in the past (warn only) |
| Priority | `Dropdown` | No (default: Medium) | One of: Low, Medium, High |

---

### Component: `Navbar`

**Responsibility**: Top navigation bar present on all authenticated pages. Displays the app name and the authenticated user's menu.

**Layout Structure**

```
┌──────────────────────────────────────────────────────┐
│  [App Name / Logo]              [User Name ▾]         │
│                                  └── [Logout]         │
└──────────────────────────────────────────────────────┘
```

**Props Interface**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `user` | `{ name: string; email: string }` | Yes | Authenticated user info |
| `onLogout` | `function` | Yes | Called when logout is selected |

**Interaction Behavior**

| Trigger | Action |
|---------|--------|
| Click user name / avatar | Opens dropdown user menu |
| Click Logout in menu | Calls `onLogout()`; session ends; redirect to `/login` |
| Click outside menu | Closes user menu dropdown |

**Accessibility**: User menu dropdown is keyboard navigable. Logout item is reachable by keyboard.

---

## API Integration Layer

### `/lib/api.ts` — API Client

**Responsibility**: Centralized module for all HTTP requests to the backend. Attaches JWT Authorization header to every request. Exports typed functions used by page components.

**Exported Functions**

| Function | Method | Endpoint | Description |
|----------|--------|----------|-------------|
| `getTasks(userId)` | GET | `/api/{user_id}/tasks` | Fetch all tasks for user |
| `createTask(userId, data)` | POST | `/api/{user_id}/tasks` | Create a new task |
| `updateTask(userId, id, data)` | PUT | `/api/{user_id}/tasks/{id}` | Update an existing task |
| `deleteTask(userId, id)` | DELETE | `/api/{user_id}/tasks/{id}` | Delete a task |
| `toggleComplete(userId, id)` | PATCH | `/api/{user_id}/tasks/{id}/complete` | Toggle task completion |

**Authorization**

- Every request includes: `Authorization: Bearer <token>`
- Token is retrieved from the active session (managed by Better Auth)
- On 401 response: clear session and redirect to `/login`

**Error Handling**

- Network errors → throw with user-friendly message
- 4xx responses → throw with server error message from response body
- 5xx responses → throw with generic "Something went wrong" message
- All functions return typed results; callers handle errors via try/catch

---

## Component Dependency Map

```
Navbar
  └── Dropdown (user menu)

Dashboard Page
  ├── Navbar
  ├── Button (Add Task)
  ├── Dropdown (sort)
  ├── Filter buttons / tabs
  ├── TaskList
  │     └── TaskCard (× n)
  │           ├── Button (Edit, Delete)
  │           └── Toggle (complete)
  ├── Modal (Add Task)
  │     └── TaskForm
  │           ├── Input (× 3)
  │           └── Dropdown (priority)
  └── Modal (Edit Task)
        └── TaskForm (pre-filled)

Login Page
  ├── Input (email, password)
  └── Button (submit)

Signup Page
  ├── Input (name, email, password)
  └── Button (submit)

Toast (global, rendered at app root)
```
