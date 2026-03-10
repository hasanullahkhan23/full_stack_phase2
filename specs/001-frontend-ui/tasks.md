# Tasks: Frontend UI – Todo Web Application

**Input**: Design documents from `/specs/001-frontend-ui/`
**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | contracts/api.md ✅ | quickstart.md ✅

**Tests**: No test tasks generated — not explicitly requested in the feature specification. Unit test stubs are noted in the Polish phase as optional.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Each phase delivers a working, independently testable increment.

## Format: `[ID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no shared dependencies on in-progress tasks)
- **[US#]**: User story this task belongs to (maps to spec.md priorities)
- No story label = Setup, Foundational, or Polish phase task

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the Next.js frontend project and configure all tooling before any feature work begins.

- [x] T001 Initialize Next.js 16+ project with TypeScript in `frontend/` using App Router (`npx create-next-app@latest frontend --typescript --tailwind --app --no-src-dir`)
- [x] T002 Verify and finalize `frontend/tsconfig.json` — ensure `paths` alias `@/*` maps to `frontend/*` and `strict: true` is set
- [x] T003 [P] Configure Tailwind CSS — verify `frontend/tailwind.config.ts` content array covers `./app/**/*.{ts,tsx}` and `./components/**/*.{ts,tsx}`
- [x] T004 [P] Set up environment variable file `frontend/.env.local` with `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_AUTH_URL` (values: `http://localhost:8000`); add `.env.local` to `frontend/.gitignore`
- [x] T005 Create the full folder structure under `frontend/`: `app/login/`, `app/signup/`, `app/dashboard/`, `components/ui/`, `components/tasks/`, `hooks/`, `lib/`, `types/`, `styles/`

**Checkpoint**: `cd frontend && npm run dev` starts without errors. `http://localhost:3000` responds (default Next.js page).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core types, API client, auth client, route protection, global layout, and atomic UI components. ALL must be complete before any user story implementation begins.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Types

- [x] T006 [P] Create TypeScript task domain types in `frontend/types/task.ts` — define and export: `Priority` (`'low' | 'medium' | 'high'`), `FilterType` (`'all' | 'active' | 'completed'`), `SortType` (`'due_date' | 'priority' | 'created_at'`), `Task` interface (fields: `id`, `user_id`, `title`, `description: string | null`, `completed`, `due_date: string | null`, `priority: Priority`, `created_at`, `updated_at`), `TaskFormValues` interface (fields: `title`, `description`, `due_date`, `priority: Priority`), `TaskFormErrors` interface (optional per-field error strings), `CreateTaskPayload`, `UpdateTaskPayload`, and constants `PRIORITY_OPTIONS`, `SORT_OPTIONS`, `FILTER_OPTIONS`
- [x] T007 [P] Create TypeScript user/session types in `frontend/types/user.ts` — define and export: `User` interface (`id`, `name`, `email`), `Session` interface (`user: User`, `token: string`, `expiresAt: string`)

### Auth & API Infrastructure

- [x] T008 Create Better Auth client configuration in `frontend/lib/auth.ts` — call `createAuthClient({ baseURL: process.env.NEXT_PUBLIC_AUTH_URL! })` and export `authClient`
- [x] T009 Implement API client in `frontend/lib/api.ts` — implement internal `getAuthHeader()` that reads JWT from Better Auth session; implement and export all five typed functions: `getTasks(userId): Promise<Task[]>`, `createTask(userId, data: CreateTaskPayload): Promise<Task>`, `updateTask(userId, id, data: UpdateTaskPayload): Promise<Task>`, `deleteTask(userId, id): Promise<void>`, `toggleComplete(userId, id): Promise<Task>`; each function attaches `Authorization: Bearer <token>` header; on 401 response call `authClient.signOut()` and redirect to `/login`; normalize all errors per `contracts/api.md` error table
- [x] T010 Implement route protection in `frontend/middleware.ts` — protect `/dashboard` (redirect to `/login` if no session); redirect `/login` and `/signup` to `/dashboard` if session is active; export `config.matcher` covering `['/dashboard/:path*', '/login', '/signup']`

### Global Layout & Styles

- [x] T011 Write base Tailwind styles in `frontend/styles/globals.css` — include `@tailwind base`, `@tailwind components`, `@tailwind utilities`; add `html, body { height: 100%; }` and `body { min-height: 100vh; background-color: #f9fafb; }`
- [x] T012 Implement root layout in `frontend/app/layout.tsx` — import `globals.css`; set `<html lang="en">`; render `{children}` wrapped in a div; reserve a `<div id="toast-root" />` for the Toast portal (or render Toast container directly); export metadata with app title
- [x] T013 Create root redirect page `frontend/app/page.tsx` — server component that checks for active session and redirects: session present → `/dashboard`; no session → `/login`

### Atomic UI Components

- [x] T014 [P] Implement `Button` component in `frontend/components/ui/button.tsx` — accept props: `variant` (`primary | secondary | danger | ghost`, default `primary`), `loading: boolean`, `disabled: boolean`, `type`, `onClick`, `children`, `fullWidth: boolean`; render Tailwind-styled `<button>` with per-variant classes; show inline spinner SVG when `loading=true` and disable the element; add visible focus ring for keyboard accessibility
- [x] T015 [P] Implement `Input` component in `frontend/components/ui/input.tsx` — accept props: `label`, `type` (default `text`), `placeholder`, `value`, `onChange`, `error`, `required`, `disabled`, `showToggle`; always render visible `<label>` above the input; render error message below input when `error` is set with red border on field; for password type with `showToggle=true` render eye icon button that toggles field between `type="password"` and `type="text"`; support `textarea` type rendering `<textarea>` instead of `<input>`
- [x] T016 [P] Implement `Dropdown` component in `frontend/components/ui/dropdown.tsx` — accept props: `options: Array<{label: string, value: string}>`, `value`, `onChange`, `label`, `placeholder`, `disabled`; render trigger button showing selected label or placeholder with down-arrow icon; render option list below trigger when open; close on outside click or Escape key; highlight selected option; fully keyboard navigable (arrow keys, Enter to select)
- [x] T017 [P] Implement `Modal` component in `frontend/components/ui/modal.tsx` — accept props: `isOpen`, `onClose`, `title`, `children`, `footer`; render semi-transparent backdrop overlay when open; render centered dialog card with header (`title` + ✕ close button) and `children` body; close on backdrop click or Escape key press; lock body scroll while open; trap focus inside modal when open; render nothing when `isOpen=false`
- [x] T018 [P] Implement `Toast` component and context in `frontend/components/ui/toast.tsx` — define `ToastItem` type with `id`, `message`, `variant: 'success' | 'error' | 'info'`, `duration`; render stacked toast list fixed to top-right on desktop / top-center on mobile; each toast has per-variant background color (green/red/blue), message text, and ✕ dismiss button; auto-dismiss after `duration` ms using `setTimeout`
- [x] T019 Implement `useToast` hook in `frontend/hooks/use-toast.ts` — maintain a queue of `ToastItem[]` in `useState`; export `showToast({ message, variant, duration })` function that appends a new toast with unique ID; export `dismissToast(id)` that removes by ID; export the queue for the Toast renderer; wire auto-dismiss by calling `dismissToast` after `duration` ms

**Checkpoint**: Foundation complete. Atomic components render correctly in isolation. API client functions are typed. Route protection redirects work. User story implementation can begin.

---

## Phase 3: User Story 1 – Authenticated Task Management (Priority: P1) 🎯 MVP

**Goal**: Logged-in user can view all their tasks on the dashboard, toggle completion, add new tasks via a modal, edit existing tasks via a modal, and delete tasks — all without leaving the page.

**Independent Test**: Log in with a valid account → dashboard loads with task list → create a task (appears in list) → edit it (title updates) → toggle complete (strikethrough appears immediately) → delete it (removed from list). Empty state appears when no tasks exist.

### Hooks

- [x] T020 [US1] Implement `useAuth` hook in `frontend/hooks/use-auth.ts` — call `authClient.useSession()` to get the current session; extract `user: User` and `token: string`; expose `user`, `isLoading`, and `logout()` function (calls `authClient.signOut()` then `router.push('/login')`); return `null` user if no session
- [x] T021 [US1] Implement `useTasks` hook in `frontend/hooks/use-tasks.ts` — accept `userId: string`; on mount, call `getTasks(userId)` and store result in `tasks: Task[]`; manage `loading: boolean` and `error: string | null`; expose `addTask(payload: CreateTaskPayload)` that calls `createTask`, appends to list, shows success toast; expose `editTask(id, payload: UpdateTaskPayload)` that calls `updateTask`, replaces task in list, shows success toast; expose `removeTask(id)` that shows confirmation, calls `deleteTask`, removes from list, shows success toast; expose `toggleTask(id)` with optimistic update (flip `completed` immediately, call `toggleComplete`, revert on error + show error toast); on any API error show error toast via `showToast`

### Domain Components

- [x] T022 [P] [US1] Implement `TaskForm` component in `frontend/components/tasks/task-form.tsx` — stateless; accept props: `values: TaskFormValues`, `errors: TaskFormErrors`, `onChange(field, value)`, `disabled: boolean`; render four fields using atomic components: Title (`Input` text, required), Description (`Input` textarea, optional), Due Date (`Input` date, optional), Priority (`Dropdown` with `PRIORITY_OPTIONS`); show per-field error strings from `errors` prop
- [x] T023 [P] [US1] Implement `Navbar` component in `frontend/components/tasks/navbar.tsx` — accept props: `user: User`, `onLogout()`; render fixed top bar with app title on the left and user name/email on the right inside a clickable trigger; clicking trigger toggles a dropdown menu with a "Logout" item; clicking Logout calls `onLogout()`; click outside the menu closes it; keyboard navigable
- [x] T024 [US1] Implement `TaskCard` component in `frontend/components/tasks/task-card.tsx` — accept props: `task: Task`, `onToggleComplete(id)`, `onEdit(id)`, `onDelete(id)`; render card with: checkbox/toggle for completion status (checked = `task.completed`), `task.title` (strikethrough when completed), truncated `task.description`, formatted `task.due_date`, priority badge with color (Low=gray, Medium=amber, High=red), Edit `Button` (ghost), Delete `Button` (danger); completed cards have reduced opacity; clicking toggle calls `onToggleComplete(task.id)`; Edit calls `onEdit(task.id)`; Delete shows inline "Are you sure?" confirmation before calling `onDelete(task.id)`
- [x] T025 [US1] Implement `TaskList` component in `frontend/components/tasks/task-list.tsx` — accept props: `tasks: Task[]`, `loading: boolean`, `emptyMessage: string`, `onToggleComplete`, `onEdit`, `onDelete`; when `loading=true` render 3 skeleton placeholder cards (gray animated pulse blocks); when `tasks.length === 0` and not loading render empty state: icon + `emptyMessage` text + optional CTA; otherwise render a `TaskCard` for each task in array order

### Dashboard Page

- [x] T026 [US1] Create Dashboard page shell in `frontend/app/dashboard/page.tsx` — client component (`'use client'`); call `useAuth()` and `useTasks(user.id)`; render `<Navbar user={user} onLogout={logout} />`; render page header ("Tasks") with `<Button>+ Add Task</Button>`; render `<TaskList>` with `loading`, empty message "You have no tasks yet. Create one to get started.", and task action handlers; wire Add Task button to open Add Task `<Modal>`
- [x] T027 [US1] Implement Add Task modal in `frontend/app/dashboard/page.tsx` — manage `showAddModal: boolean` and `addForm: TaskFormValues` (initialized to defaults) in `useState`; render `<Modal isOpen={showAddModal} title="Add New Task" onClose={closeAddModal}>`; inside render `<TaskForm>` bound to `addForm` state; run `validateTaskForm(addForm)` on submit — show errors if invalid; on valid submit call `addTask(payload)`, close modal, reset form; render Cancel + Save Task `<Button>` in modal footer with loading state during save; show error toast if save fails
- [x] T028 [US1] Implement Edit Task modal in `frontend/app/dashboard/page.tsx` — manage `editingTaskId: string | null` and `editForm: TaskFormValues` in `useState`; opening edit (`onEdit(id)`) finds the task by id and pre-populates `editForm` with its current values; render `<Modal isOpen={!!editingTaskId} title="Edit Task" onClose={closeEditModal}>`; same `<TaskForm>` pattern as Add; on valid submit call `editTask(editingTaskId, payload)`, close modal; render Cancel + Save Changes `<Button>` in footer

**Checkpoint**: US1 fully functional. Dashboard shows tasks, toggle works optimistically, Add/Edit modals work, Delete confirms then removes. Empty state visible when no tasks. Toasts appear on all outcomes.

---

## Phase 4: User Story 2 – New User Registration (Priority: P2)

**Goal**: New visitors can create an account with name, email, and password and are redirected to the dashboard upon success.

**Independent Test**: Navigate to `/signup` → fill in valid name, email, password → click "Create Account" → redirected to `/dashboard` with session active. Invalid inputs show field-level error messages. Duplicate email shows error without clearing other fields.

- [x] T029 [US2] Implement Signup page in `frontend/app/signup/page.tsx` — client component; manage `form: {name, email, password}` and `errors: {name?, email?, password?}` in `useState`; render centered card with app logo/name, three `<Input>` fields (name=text, email=email, password=password with `showToggle=true`), optional password strength hint below password field, `<Button fullWidth>Create Account</Button>` with loading state, link to `/login`; `validateSignupForm()` checks: name ≥ 2 chars, email valid format, password ≥ 8 chars; on valid submit call `authClient.signUp.email({ name, email, password })`; on success call `router.push('/dashboard')`; on error show field-level error or toast for duplicate email; preserve all field values on error

**Checkpoint**: US2 functional. A new user can register and land on the dashboard.

---

## Phase 5: User Story 3 – Returning User Authentication (Priority: P3)

**Goal**: Registered users can log in with email and password and access their dashboard. Invalid credentials show an error without revealing which field was wrong.

**Independent Test**: Navigate to `/login` → enter valid email and password → redirected to `/dashboard`. Invalid credentials show generic error message. Password toggle works. Loading state appears on submit.

- [x] T030 [US3] Implement Login page in `frontend/app/login/page.tsx` — client component; manage `form: {email, password}` and `formError: string | null` in `useState`; render centered card with app logo/name, email `<Input>`, password `<Input showToggle>`, `<Button fullWidth>Login</Button>` with loading state, link to `/signup`; `validateLoginForm()` checks: email non-empty + valid format, password non-empty; on valid submit call `authClient.signIn.email({ email, password })`; on success call `router.push('/dashboard')`; on auth failure set `formError` to generic message ("Invalid email or password") — never reveal which field failed; preserve email field value on error; clear `formError` when user starts typing

**Checkpoint**: US3 functional. Login page works end-to-end. Middleware correctly redirects already-authenticated users away from `/login`.

---

## Phase 6: User Story 4 – Task Filtering and Sorting (Priority: P4)

**Goal**: Users with multiple tasks can filter by status (All / Active / Completed) and sort by due date, priority, or creation date. Filtering and sorting are instant (client-side, no re-fetch).

**Independent Test**: Create 5 tasks with varied statuses, priorities, and due dates → select "Active" filter → only incomplete tasks shown → select "Completed" → only complete tasks → select sort "Priority" → tasks reorder High→Medium→Low → filtered empty state appears when no tasks match filter.

- [x] T031 [US4] Extend `useTasks` hook in `frontend/hooks/use-tasks.ts` — add `filter: FilterType` (default `'all'`) and `sort: SortType` (default `'created_at'`) to state; expose `setFilter(f: FilterType)` and `setSort(s: SortType)` setters; compute and expose `filteredTasks: Task[]` as a derived value (apply filter then sort to raw `tasks` array on every render); sort logic: `due_date` → ascending date (nulls last), `priority` → High/Medium/Low descending, `created_at` → newest first
- [x] T032 [US4] Add filter controls to Dashboard in `frontend/app/dashboard/page.tsx` — render three toggle buttons ("All", "Active", "Completed") below the page header; active filter button has distinct styling (primary variant); clicking a button calls `setFilter(value)`; pass `filteredTasks` (not raw `tasks`) to `<TaskList>`
- [x] T033 [US4] Add sort control to Dashboard in `frontend/app/dashboard/page.tsx` — render `<Dropdown options={SORT_OPTIONS} value={sort} onChange={setSort} label="Sort by" />` aligned to the right of the filter controls; sort applies immediately to `filteredTasks`
- [x] T034 [US4] Update `TaskList` empty state for filtered results in `frontend/components/tasks/task-list.tsx` — accept `isFiltered: boolean` prop; when empty and `isFiltered=true` render "No tasks match this filter" with a "Clear filter" action; when empty and `isFiltered=false` render "You have no tasks yet" with "Create your first task" CTA

**Checkpoint**: US4 functional. Filtering and sorting work client-side with no additional API calls. Each filter/sort combination shows correct tasks.

---

## Phase 7: User Story 5 – User Session Management (Priority: P5)

**Goal**: Logged-in users can see their identity in the navbar and log out, ending their session and being returned to the login page. Back-button navigation after logout cannot access the dashboard.

**Independent Test**: Log in → navbar shows user name → click user menu → click Logout → redirected to `/login` → press browser Back → cannot access `/dashboard` (redirected to `/login` again by middleware).

- [x] T035 [US5] Wire logout handler in Dashboard in `frontend/app/dashboard/page.tsx` — the `onLogout` prop passed to `<Navbar>` must call `authClient.signOut()` (from `useAuth().logout()`) and then `router.push('/login')`; after signOut the middleware must prevent re-access; verify that the session cookie is cleared so the middleware redirect fires on back-button navigation
- [x] T036 [US5] Validate session expiry flow in `frontend/lib/api.ts` — confirm that the 401 handler inside `getAuthHeader()` or the fetch wrapper calls `authClient.signOut()` and performs `window.location.href = '/login'`; add an `info` toast before redirect: "Your session has expired. Please log in again."

**Checkpoint**: US5 functional. All 5 user stories are independently functional and integrated. The complete application flow works end-to-end.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Responsive layout verification, UX refinements, and final integration validation across all user stories.

- [x] T037 [P] Verify mobile responsive layout at 375px viewport — open each page (`/login`, `/signup`, `/dashboard`) in browser devtools at 375px width; confirm: auth cards are full-width, dashboard task cards stack correctly, modals are full-screen or near-full-screen, navbar user menu is accessible, filter/sort controls wrap or stack on small screens; fix any Tailwind responsive class gaps
- [x] T038 [P] Add password strength indicator to Signup page in `frontend/app/signup/page.tsx` — below the password `<Input>` render a simple strength bar (weak/fair/strong) based on password length and character variety: <8 chars = weak (red), 8–11 mixed chars = fair (amber), 12+ with numbers/symbols = strong (green); updates on every keystroke
- [x] T039 [P] Review and normalize all Toast messages — audit every `showToast` call across dashboard, hooks, and api.ts; ensure success toasts use `variant: 'success'`, error toasts use `variant: 'error'`, session expiry uses `variant: 'info'`; verify messages are user-friendly (no technical jargon, no stack traces)
- [x] T040 Run final integration validation per `frontend/specs/001-frontend-ui/quickstart.md` — follow the quickstart checklist: env vars set, `npm run dev` starts, each route behaves per the routing table, all 5 API functions callable from dashboard, mobile layout passes at 375px; fix any deviation from spec

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — BLOCKS all user story phases
- **Phase 3 (US1)**: Depends on Phase 2 — highest priority, implement first
- **Phase 4 (US2)**: Depends on Phase 2 — can start after Phase 2 (parallel with Phase 3 if staffed)
- **Phase 5 (US3)**: Depends on Phase 2 — can start after Phase 2 (parallel with Phases 3–4 if staffed)
- **Phase 6 (US4)**: Depends on Phase 3 (US1) — filter/sort extends the dashboard
- **Phase 7 (US5)**: Depends on Phase 3 (US1) — logout wires into the dashboard
- **Phase 8 (Polish)**: Depends on all story phases complete

### User Story Dependencies

- **US1 (P1)**: Depends only on Foundational — no dependency on other stories
- **US2 (P2)**: Depends only on Foundational — independent of US1
- **US3 (P3)**: Depends only on Foundational — independent of US1, US2
- **US4 (P4)**: Depends on US1 (extends the dashboard) — not independently startable
- **US5 (P5)**: Depends on US1 (uses the Navbar + dashboard) — not independently startable

### Within Each Story

- Hooks before pages (hooks provide data and actions to pages)
- Atomic components (Phase 2) before domain components (Phase 3+)
- Domain components before pages
- Individual `[P]`-marked tasks within the same phase can execute in parallel

### Parallel Opportunities

```
Phase 2 parallel group A (types): T006, T007
Phase 2 parallel group B (atomic UI): T014, T015, T016, T017, T018
Phase 3 parallel group (domain components): T022, T023
Phase 3 parallel group (modal depends on T024 shell): T027, T028 are sequential
Phase 4 + Phase 5: T029 (US2) and T030 (US3) are fully independent and can run in parallel
Phase 8: T037, T038, T039 all independent
```

---

## Parallel Example: User Story 1 (Phase 3)

```bash
# Step 1 — run in parallel (no dependencies between):
Task T022: Implement TaskForm component in frontend/components/tasks/task-form.tsx
Task T023: Implement Navbar component in frontend/components/tasks/navbar.tsx

# Step 2 — after T022 completes:
Task T024: Implement TaskCard (uses TaskForm indirectly via types)

# Step 3 — after T024:
Task T025: Implement TaskList (wraps TaskCard)

# Step 4 — hooks (can run alongside component work in Phase 3):
Task T020: useAuth hook
Task T021: useTasks hook  ← depends on api.ts (T009, Phase 2)

# Step 5 — after T020, T021, T025, T023 all complete:
Task T026: Dashboard page shell
Task T027: Add Task modal (extends T026)
Task T028: Edit Task modal (extends T026)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T005)
2. Complete Phase 2: Foundational (T006–T019) — this is the critical path
3. Complete Phase 3: US1 (T020–T028) — full task management dashboard
4. **STOP and VALIDATE**: A logged-in user can manage tasks end-to-end
5. Demo/ship as MVP

### Incremental Delivery

1. Setup + Foundational → atomic components and infrastructure ready
2. + US1 → working dashboard (MVP — highest user value)
3. + US2 → new users can register
4. + US3 → returning users can log in (full auth flow)
5. + US4 → power users can filter and sort
6. + US5 → session management complete
7. + Polish → production-ready UI

### Single Developer Sequence

```
T001 → T002 → T003 → T004 → T005 →
T006 → T007 → T008 → T009 → T010 → T011 → T012 → T013 →
T014 → T015 → T016 → T017 → T018 → T019 →
[Phase 2 complete]
T020 → T021 → T022 → T023 → T024 → T025 → T026 → T027 → T028 →
[US1 MVP complete — validate here]
T029 → T030 → T031 → T032 → T033 → T034 → T035 → T036 →
T037 → T038 → T039 → T040
```

---

## Notes

- `[P]` tasks operate on different files with no in-progress dependencies — safe to parallelize
- `[US#]` label maps each task to a user story for traceability back to `spec.md`
- Each user story phase ends with a **Checkpoint** — validate the story independently before moving on
- Optimistic update for `toggleTask` (T021) is critical for perceived performance — implement the revert-on-error path before considering it done
- The Dashboard page (T026–T028) is intentionally split into three tasks to allow focused, reviewable diffs
- No separate `/tasks/[id]/edit` route is implemented — the plan supersedes the user's original routing suggestion; edit is modal-based per `specs/ui/pages.md` (Constitution V: spec is authoritative)
