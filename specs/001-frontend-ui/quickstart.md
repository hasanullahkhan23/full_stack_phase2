# Quickstart: Frontend UI – Todo Web Application

**Branch**: `001-frontend-ui`
**Date**: 2026-03-05

---

## Prerequisites

- Node.js 20+ (for Next.js 16+)
- `npm` or `pnpm` (pnpm recommended for monorepo)
- Backend running at a known URL (see backend spec/constitution)
- Better Auth configured on the backend

---

## Environment Variables

Create `frontend/.env.local`:

```env
# Base URL of the FastAPI backend
NEXT_PUBLIC_API_URL=http://localhost:8000

# Better Auth — must match the backend configuration
NEXT_PUBLIC_AUTH_URL=http://localhost:8000
```

> Do NOT commit `.env.local`. It is gitignored by default in Next.js.

---

## Installation

```bash
cd frontend
npm install
# or
pnpm install
```

### Required Packages

| Package | Purpose |
|---------|---------|
| `next` | App Router framework |
| `react` + `react-dom` | React runtime |
| `typescript` | Language |
| `tailwindcss` | Utility CSS |
| `postcss` + `autoprefixer` | Tailwind build pipeline |
| `@better-auth/client` | Auth session management |
| `@types/react` + `@types/node` | TypeScript definitions |

---

## Development Server

```bash
cd frontend
npm run dev
```

Opens at `http://localhost:3000`.

**Default route behavior**:
- `/` → redirects to `/login` (if no session) or `/dashboard` (if session active)
- `/login` → login page
- `/signup` → signup page
- `/dashboard` → task management (protected — redirects to `/login` if unauthenticated)

---

## Production Build

```bash
cd frontend
npm run build
npm start
```

---

## File Bootstrap Order

When implementing from scratch, create files in this dependency order to avoid import errors:

```
1. frontend/types/task.ts          # No dependencies
2. frontend/types/user.ts          # No dependencies
3. frontend/lib/auth.ts            # Better Auth client setup
4. frontend/lib/api.ts             # Depends on: types, auth
5. frontend/middleware.ts          # Depends on: auth
6. frontend/styles/globals.css     # Tailwind base styles
7. frontend/app/layout.tsx         # Depends on: globals.css, toast component
8. frontend/components/ui/button.tsx
9. frontend/components/ui/input.tsx
10. frontend/components/ui/dropdown.tsx
11. frontend/components/ui/modal.tsx
12. frontend/components/ui/toast.tsx
13. frontend/hooks/use-toast.ts    # Depends on: toast component
14. frontend/hooks/use-auth.ts     # Depends on: auth, types/user
15. frontend/hooks/use-tasks.ts    # Depends on: api, types/task
16. frontend/components/tasks/task-form.tsx   # Depends on: ui/*, types
17. frontend/components/tasks/task-card.tsx   # Depends on: ui/button, types
18. frontend/components/tasks/task-list.tsx   # Depends on: task-card, types
19. frontend/components/tasks/navbar.tsx      # Depends on: ui/dropdown, types/user
20. frontend/app/page.tsx          # Root redirect
21. frontend/app/login/page.tsx    # Depends on: ui/*, hooks/use-auth
22. frontend/app/signup/page.tsx   # Depends on: ui/*, hooks/use-auth
23. frontend/app/dashboard/page.tsx  # Depends on: all task components + hooks
```

---

## Key Configuration Files

### `tailwind.config.ts`

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
export default config
```

### `middleware.ts`

```typescript
// Protects /dashboard — redirect to /login if unauthenticated
// Redirects /login and /signup to /dashboard if session active
export const config = {
  matcher: ['/dashboard/:path*', '/login', '/signup'],
}
```

### `lib/auth.ts`

```typescript
import { createAuthClient } from '@better-auth/client'

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_AUTH_URL!,
})
```

---

## Component Usage Examples

### Rendering the Dashboard (simplified)

```tsx
// app/dashboard/page.tsx — conceptual structure
export default function DashboardPage() {
  const { session } = useAuth()
  const {
    filteredTasks, loading, filter, sort,
    setFilter, setSort,
    addTask, editTask, removeTask, toggleTask
  } = useTasks(session.user.id)

  return (
    <>
      <Navbar user={session.user} onLogout={handleLogout} />
      <main>
        {/* Filter/Sort controls */}
        {/* Add Task button → opens Modal with TaskForm */}
        <TaskList
          tasks={filteredTasks}
          loading={loading}
          onToggleComplete={toggleTask}
          onEdit={(id) => openEditModal(id)}
          onDelete={removeTask}
        />
      </main>
    </>
  )
}
```

### Using the API Client

```typescript
// lib/api.ts — conceptual usage
import { getTasks, createTask } from '@/lib/api'

// Fetch all tasks
const tasks = await getTasks(userId)

// Create a task
const newTask = await createTask(userId, {
  title: 'Buy groceries',
  description: null,
  due_date: '2026-03-10',
  priority: 'medium',
})
```

---

## Running Tests

```bash
cd frontend
npm test                  # Jest + React Testing Library
npm test -- --watch       # Watch mode
npm test -- --coverage    # Coverage report
```

Test files live at:
```
frontend/__tests__/
├── lib/
│   └── api.test.ts
├── hooks/
│   └── use-tasks.test.ts
└── components/
    ├── task-form.test.tsx
    └── task-card.test.tsx
```

---

## Troubleshooting

| Problem | Resolution |
|---------|-----------|
| 401 errors on all API calls | Verify `NEXT_PUBLIC_API_URL` matches the backend URL and Better Auth is configured |
| Dashboard redirects to login | Better Auth session not establishing — check `NEXT_PUBLIC_AUTH_URL` |
| Tailwind styles not applying | Verify `globals.css` is imported in `app/layout.tsx` |
| TypeScript errors on `Task` type | Ensure `due_date` / `priority` fields match backend response exactly |
| Modal doesn't close on Escape | Verify `useEffect` keydown listener in `modal.tsx` has cleanup |
