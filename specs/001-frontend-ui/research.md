# Research: Frontend UI – Todo Web Application

**Branch**: `001-frontend-ui`
**Date**: 2026-03-05
**Phase**: 0 — Outline & Research

---

## Overview

All technical decisions were resolvable from the project constitution, spec documents, and established Next.js 16+ App Router patterns. No NEEDS CLARIFICATION items were identified. This document records each decision, its rationale, and alternatives considered.

---

## Decision 1: Authentication Integration Pattern

**Decision**: Use Better Auth's official client library (`@better-auth/client`) with `createAuthClient()`. Session is read client-side via `useSession()` hook or server-side via `auth.api.getSession()` in middleware.

**Rationale**: Better Auth is explicitly mandated by the constitution. Its client package provides React hooks and session utilities that eliminate manual token storage and retrieval. The session object from Better Auth exposes the JWT token needed for API calls.

**Alternatives Considered**:
- Manual JWT in `localStorage`: Rejected — XSS risk; Better Auth handles storage securely.
- Cookies-only approach: Better Auth manages cookies automatically; no manual cookie handling needed.
- NextAuth.js: Rejected — constitution mandates Better Auth.

**Implementation pattern**:
```
lib/auth.ts → createAuthClient({ baseURL: process.env.NEXT_PUBLIC_API_URL })
Dashboard/hooks → const { data: session } = authClient.useSession()
middleware.ts → check session cookie presence → redirect if missing
```

---

## Decision 2: JWT Attachment to API Calls

**Decision**: `lib/api.ts` retrieves the JWT from the Better Auth session and attaches it as `Authorization: Bearer <token>` to every request.

**Rationale**: The constitution mandates JWT bearer tokens on all endpoints. Better Auth's session object includes the token. Centralizing this in `lib/api.ts` ensures no component ever makes an unauthenticated call.

**Alternatives Considered**:
- Auto-cookie approach: Browser sends cookies automatically, but backend expects `Authorization` header per constitution spec.
- Per-component token retrieval: Rejected — violates DRY and risks inconsistent attachment.

**Error handling on 401**:
- `lib/api.ts` catches 401 responses, calls `authClient.signOut()`, and triggers a redirect to `/login`.

---

## Decision 3: Route Protection Strategy

**Decision**: `middleware.ts` at the `frontend/` root intercepts all requests to `/dashboard`. It checks for a valid Better Auth session cookie. Missing/invalid session → redirect to `/login`. Valid session on `/login` or `/signup` → redirect to `/dashboard`.

**Rationale**: Middleware executes before any page component renders, providing the earliest protection point. This prevents dashboard content from ever reaching an unauthenticated user, even momentarily. It is the idiomatic App Router pattern for route protection.

**Alternatives Considered**:
- Client-side redirect in `useEffect`: Rejected — causes flash of protected content; session check is async.
- Server component session check on each page: Possible but duplicates logic across pages; middleware is a single enforcement point.

**Middleware matcher config**:
```typescript
export const config = {
  matcher: ['/dashboard/:path*'],
}
```

---

## Decision 4: Form Validation Strategy

**Decision**: Manual client-side validation using vanilla TypeScript functions. No external validation library (no Zod, Yup, React Hook Form).

**Rationale**: The form fields are simple (title, description, due date, priority). Validation rules are minimal (required, maxLength, format). For hackathon scope, a validation library adds bundle size and configuration overhead without meaningful benefit. The spec's validation rules fit in <20 lines of TypeScript per form.

**Alternatives Considered**:
- Zod: Excellent for API contract validation, appropriate if sharing schemas with backend. Rejected for client forms — overkill for 4 fields.
- React Hook Form: Reduces boilerplate but adds a dependency. Rejected — forms are controlled components with useState; existing pattern is clear.
- HTML5 native validation: Rejected — `required`, `minlength` attributes are unreliable across browsers and don't support custom messages per spec.

**Validation approach**:
- Validation function per form: `validateLoginForm()`, `validateSignupForm()`, `validateTaskForm()`
- Returns `TaskFormErrors` (or equivalent) object: `{ title?: string; email?: string; ... }`
- Called on submit; errors stored in `useState`; cleared on successful submission

---

## Decision 5: State Management Architecture

**Decision**: `useState` + `useEffect` + three custom hooks (`use-tasks.ts`, `use-auth.ts`, `use-toast.ts`). No external state management library.

**Rationale**: The dashboard owns all task state. It has a shallow component tree (3 levels: Dashboard → TaskList → TaskCard). State is not shared between unrelated subtrees. Custom hooks provide clean encapsulation without introducing global state. Constitution mandates minimum complexity.

**`use-tasks.ts` responsibilities**:
- `tasks: Task[]` — source of truth for task list
- `loading: boolean` — fetch in progress
- `error: string | null` — fetch or mutation error
- `filter: FilterType` — current filter ('all' | 'active' | 'completed')
- `sort: SortType` — current sort ('due_date' | 'priority' | 'created_at')
- `filteredTasks: Task[]` — derived: tasks filtered + sorted (computed, not stored)
- `addTask()`, `editTask()`, `removeTask()`, `toggleTask()` — CRUD actions
- `setFilter()`, `setSort()` — view state actions

**Alternatives Considered**:
- Zustand: Lightweight and popular. Rejected — no shared state needed across component trees; single custom hook achieves the same result without adding a dependency.
- React Context: Appropriate if session/user data needs to be deeply nested. Considered for user state only; Better Auth's `useSession()` hook already handles this without a custom Context.
- SWR / React Query: Excellent for server state with caching. Rejected — adds a dependency; at hackathon scale, simple `useEffect` fetch on mount is sufficient and easier to audit.

---

## Decision 6: Optimistic Updates for Toggle Complete

**Decision**: `toggleComplete` updates the local task array immediately (optimistic), then makes the API call. On error, the update is reverted and a toast is shown.

**Rationale**: SC-004 requires 95% of primary actions to complete without a page reload. SC-006 requires feedback within 1 second. Optimistic updates make the toggle feel instant (zero perceived latency). Reversion on error is user-friendly and honest.

**Implementation pattern**:
```typescript
// In use-tasks.ts
async function toggleTask(id: string) {
  // 1. Optimistic update
  setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  try {
    await toggleComplete(userId, id)
  } catch {
    // 2. Revert on failure
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
    showToast({ message: 'Failed to update task. Please try again.', variant: 'error' })
  }
}
```

---

## Decision 7: Toast Notification System

**Decision**: Custom `use-toast.ts` hook manages a queue of toast objects. A `ToastContainer` component renders the queue. Both are initialized at `app/layout.tsx` level (global).

**Rationale**: Toasts must be triggerable from any component (dashboard, modals, hooks). Rendering at the root layout ensures a single container. A simple queue (array in useState) covers all scenarios without a library.

**Alternatives Considered**:
- `react-hot-toast` / `sonner`: Production-quality libraries. Rejected — adds a dependency for functionality achievable in <50 lines. The spec defines all needed toast variants (success, error, info).
- React Context for toast: Appropriate pattern. Implemented as a context internally by `use-toast.ts` if needed, but kept simple — a shared module with a ref to the setter function is simpler.

---

## Decision 8: Tailwind CSS Setup

**Decision**: Standard Tailwind setup with `globals.css` containing `@tailwind base; @tailwind components; @tailwind utilities`. Tailwind config extends default theme with project-specific colors if needed (e.g., priority badge colors).

**Rationale**: Tailwind CSS is mandated by the constitution. App Router requires the `globals.css` to be imported in `app/layout.tsx`. No CSS Modules or Styled Components — utility-first classes in JSX components per Tailwind convention.

**Color mapping for priority badges**:
- Low: `bg-gray-100 text-gray-600`
- Medium: `bg-amber-100 text-amber-700`
- High: `bg-red-100 text-red-700`

---

## Decision 9: Testing Approach

**Decision**: Jest + React Testing Library for component unit tests. Tests live in `frontend/__tests__/` mirroring the component structure. Playwright E2E tests are out of scope for the initial hackathon implementation.

**Rationale**: RTL tests component behavior (user perspective), not implementation details. Jest is the standard test runner for Next.js. E2E tests require a running backend — deferred to post-hackathon.

**Priority test targets**:
1. `lib/api.ts` — mock fetch, verify JWT attachment and error handling
2. `use-tasks.ts` — mock API, verify optimistic updates and reversion
3. `task-form.tsx` — verify validation messages appear on submit
4. `task-card.tsx` — verify toggle, edit, delete callbacks fire correctly
5. Middleware — verify redirect behavior for protected/public routes

---

## Resolved: No NEEDS CLARIFICATION Items

All unknowns from the technical context were resolved through constitution review and established patterns. The plan may proceed directly to Phase 1 design.
