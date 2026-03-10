# Implementation Plan: Frontend UI – Todo Web Application

**Branch**: `001-frontend-ui` | **Date**: 2026-03-05 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-frontend-ui/spec.md`

---

## Summary

Build a professional, responsive frontend for the Todo application using Next.js 16+ App Router, TypeScript, and Tailwind CSS. The frontend delivers five user flows — authentication (login/signup), task management (create, read, update, delete, toggle), filtering/sorting, and session management — through 3 pages and 2 modal overlays. All backend communication is centralized in `/lib/api.ts` using JWT bearer tokens provided by Better Auth. State is managed locally with React hooks (no external state library). Route protection is enforced via Next.js middleware.

---

## Technical Context

**Language/Version**: TypeScript 5.x (Next.js 16+ App Router)
**Primary Dependencies**: Next.js 16+, Tailwind CSS 3.x, Better Auth (client), native `fetch`
**Storage**: N/A — frontend only; data persists in backend (FastAPI + Neon PostgreSQL)
**Testing**: Jest + React Testing Library (component unit tests); Playwright (E2E, optional for hackathon)
**Target Platform**: Modern web browsers (Chrome, Firefox, Safari, Edge); responsive 375px–1440px+
**Project Type**: Web application — frontend layer of the `hackathon-todo` monorepo
**Performance Goals**: Initial page load <3s; all user-initiated feedback (loading/success/error) appears within 1s (SC-006); 50+ task list renders without perceptible lag (SC-007)
**Constraints**: Fully usable at 375px viewport (SC-005); no business logic or direct DB access in `frontend/` (Constitution IV)
**Scale/Scope**: 3 full pages + 2 modal overlays, 9 UI components, ~5 custom hooks, hackathon scope

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-First Development | `spec.md`, `pages.md`, `components.md` exist and approved before any code | PASS |
| II. Agentic Development | All implementation will be generated via `/sp.implement`; no manual coding | PASS |
| III. Iterative Refinement | Corrections will flow back through spec, not direct code edits | PASS |
| IV. Separation of Concerns | `frontend/` contains only UI; no business logic or DB access | PASS |
| V. Single Source of Truth | `specs/001-frontend-ui/` is the authoritative source; divergence treated as spec deficiency | PASS |

**Constitution Check: ALL PASS — proceeding to Phase 0.**

Post-Phase 1 re-check: All design decisions (folder structure, data model, API contracts) conform to the Separation of Concerns principle. `frontend/` is isolated from `backend/`. No violations detected.

---

## Project Structure

### Documentation (this feature)

```text
specs/001-frontend-ui/
├── plan.md              # This file (/sp.plan output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── api.md           # Phase 1 output — API contract reference
└── tasks.md             # Phase 2 output (/sp.tasks — NOT created by /sp.plan)
```

### Source Code (repository root)

```text
frontend/
├── app/                          # Next.js App Router root
│   ├── layout.tsx                # Root layout — global fonts, Toast provider
│   ├── page.tsx                  # Root redirect → /login or /dashboard
│   ├── login/
│   │   └── page.tsx              # Login page (public)
│   ├── signup/
│   │   └── page.tsx              # Signup page (public)
│   └── dashboard/
│       └── page.tsx              # Dashboard — primary task management (protected)
│
├── components/
│   ├── ui/                       # Atomic components (no domain knowledge)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dropdown.tsx
│   │   ├── modal.tsx
│   │   └── toast.tsx
│   └── tasks/                    # Domain components (task-specific)
│       ├── task-card.tsx
│       ├── task-list.tsx
│       ├── task-form.tsx
│       └── navbar.tsx
│
├── hooks/
│   ├── use-tasks.ts              # Task CRUD + filter/sort state
│   ├── use-auth.ts               # Session access + logout
│   └── use-toast.ts              # Toast queue management
│
├── lib/
│   ├── api.ts                    # API client — all backend calls
│   └── auth.ts                   # Better Auth client configuration
│
├── types/
│   ├── task.ts                   # Task, TaskFormValues, TaskFormErrors, Priority, Filter, Sort
│   └── user.ts                   # User, Session
│
├── middleware.ts                  # Route protection — redirects unauthenticated users
│
└── styles/
    └── globals.css               # Tailwind base styles + custom globals
```

**Structure Decision**: Web application layout (Option 2 from template). Frontend is isolated under `frontend/`. No `src/` wrapper — Next.js App Router convention uses `app/` at the root of `frontend/`. Components split into `ui/` (atomic, domain-agnostic) and `tasks/` (domain-specific composites) to enforce the separation described in `components.md`.

---

## Architecture Decisions

### AD-001: Route Protection via Next.js Middleware

**Decision**: Implement route protection in `frontend/middleware.ts` using Better Auth's session check.

**Rationale**: Middleware runs on every request before rendering, making it the earliest possible interception point. It prevents any protected page content from being served to unauthenticated users — not just a client-side redirect. This is the idiomatic Next.js App Router approach.

**Protected routes**: `/dashboard` → redirect to `/login` if no session.
**Public-only routes**: `/login`, `/signup` → redirect to `/dashboard` if session active.

---

### AD-002: State Management — React Hooks Only

**Decision**: Use `useState`, `useEffect`, and custom hooks (`use-tasks.ts`, `use-auth.ts`, `use-toast.ts`). No external state library (no Redux, Zustand, Jotai, etc.).

**Rationale**: The feature scope is a single-page dashboard. All task state is owned by the dashboard page and passed down. The component tree depth is shallow (3 levels max). An external state library adds configuration overhead unjustified for this scope. Per constitution principle: minimum complexity needed for the current task.

**Optimistic updates**: `toggleComplete` updates local state immediately; reverts on API error.

---

### AD-003: API Client Centralization

**Decision**: All backend communication goes through `frontend/lib/api.ts`. No component makes a `fetch` call directly.

**Rationale**: Centralizing API calls enforces consistent JWT attachment, error normalization, and typed return values. It makes the backend URL base configurable from a single location. Required by both the spec (`/lib/api.ts`) and constitution API standards.

**Token source**: Better Auth client session provides the JWT; `lib/api.ts` reads it via the auth client, not from localStorage or cookies directly.

---

### AD-004: Task Modals — Not Separate Routes

**Decision**: Add Task and Edit Task are modal overlays on `/dashboard`, not separate routes (`/tasks/new`, `/tasks/[id]/edit`).

**Rationale**: The spec (`pages.md`) explicitly defines both as modal overlays. Modal UX allows task editing without losing dashboard scroll position and filter state. Separate routes would require filter/sort state to be persisted in URL or re-fetched, adding complexity unjustified for hackathon scope. The edit route `/tasks/[id]/edit` from the user's plan input is superseded by the spec decision; spec is authoritative per Constitution V.

---

### AD-005: Client-Side Filter and Sort

**Decision**: Filtering (All / Active / Completed) and sorting (by due date, priority) are applied client-side to the already-fetched task array. No re-fetch on filter/sort change.

**Rationale**: All tasks for a user are fetched once on dashboard load. Client-side filtering is instantaneous (SC-006: feedback <1s), avoids unnecessary API calls, and supports 50+ tasks without degradation (SC-007). Correct because no pagination is required at hackathon scale.

---

## Phase 0 Research Summary

> See `research.md` for full findings.

All technical decisions were determinable from the spec, constitution, and established Next.js patterns. No NEEDS CLARIFICATION items remained. Key findings:

| Topic | Decision |
|-------|----------|
| Auth integration | Better Auth `@better-auth/client` — `createAuthClient()` pattern |
| JWT for API | Better Auth session exposes token; passed as `Authorization: Bearer <token>` |
| Route protection | `middleware.ts` using Better Auth session utilities |
| Form validation | Manual client-side validation (no library); matches hackathon scope |
| Optimistic updates | Local state update → API call → revert on error (useState pattern) |
| Toast management | Custom `use-toast.ts` hook with queue; rendered at root layout |
| Tailwind setup | Standard `globals.css` with `@tailwind base/components/utilities` |
| Testing approach | Jest + RTL for component unit tests; Playwright optional for E2E |

---

## Phase 1 Design Summary

> See `data-model.md`, `contracts/api.md`, and `quickstart.md` for full artifacts.

### Data Model

TypeScript types defined in `types/task.ts` and `types/user.ts`. Key types:

- `Task` — matches backend schema (`id`, `user_id`, `title`, `description`, `completed`, `due_date`, `priority`, `created_at`, `updated_at`)
- `TaskFormValues` — controlled form state (`title`, `description`, `due_date`, `priority`)
- `TaskFormErrors` — per-field validation error strings
- `Priority` — union type `'low' | 'medium' | 'high'`
- `FilterType` — union type `'all' | 'active' | 'completed'`
- `SortType` — union type `'due_date' | 'priority' | 'created_at'`
- `User` — `{ id, name, email }`
- `Session` — `{ user: User; token: string }`

### API Contracts

Five functions in `lib/api.ts`, each mapping to a backend endpoint defined in the constitution:

| Function | Method | Path |
|----------|--------|------|
| `getTasks(userId)` | GET | `/api/{user_id}/tasks` |
| `createTask(userId, data)` | POST | `/api/{user_id}/tasks` |
| `updateTask(userId, id, data)` | PUT | `/api/{user_id}/tasks/{id}` |
| `deleteTask(userId, id)` | DELETE | `/api/{user_id}/tasks/{id}` |
| `toggleComplete(userId, id)` | PATCH | `/api/{user_id}/tasks/{id}/complete` |

All calls include `Authorization: Bearer <token>` header. On 401: clear session, redirect to `/login`.

### Component Implementation Order

Implementation order respects the dependency hierarchy from `components.md`:

1. **Types** (`types/task.ts`, `types/user.ts`) — no dependencies
2. **`lib/api.ts`** — depends on types
3. **`lib/auth.ts`** — Better Auth client setup
4. **`middleware.ts`** — depends on auth
5. **Atomic UI** (`button`, `input`, `dropdown`, `modal`, `toast`) — no domain dependencies
6. **Custom hooks** (`use-auth`, `use-toast`, `use-tasks`) — depends on api + types
7. **Composite components** (`task-form`, `task-card`, `task-list`, `navbar`) — depends on atomics + types
8. **Pages** (`login`, `signup`, `dashboard`) — depends on all above
9. **Root layout** (`layout.tsx`, `page.tsx`) — depends on toast + auth

---

## Acceptance Checks

- [ ] All 5 routes (`/`, `/login`, `/signup`, `/dashboard`, and middleware) implemented
- [ ] Unauthenticated users cannot access `/dashboard` (redirected to `/login`)
- [ ] Authenticated users on `/login` or `/signup` redirected to `/dashboard`
- [ ] All 18 functional requirements (FR-001–FR-018) traceable to a component or hook
- [ ] All 5 API functions in `lib/api.ts` with JWT header and typed responses
- [ ] `frontend/` contains no business logic or direct database access (Constitution IV)
- [ ] All components match props interfaces defined in `specs/ui/components.md`
- [ ] Mobile layout functional at 375px (SC-005)
- [ ] Loading states shown for all async operations (FR-014)
- [ ] Toast notifications shown for all success/error outcomes (FR-015, FR-016)
