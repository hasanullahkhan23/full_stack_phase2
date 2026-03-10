---
id: "004"
title: Frontend UI Implementation Tasks
stage: tasks
date: 2026-03-05
surface: agent
model: claude-sonnet-4-6
feature: frontend-ui
branch: 001-frontend-ui
user: user
command: /sp.tasks
labels: ["tasks", "frontend", "next.js", "typescript", "tailwind", "task-breakdown"]
links:
  spec: specs/001-frontend-ui/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-frontend-ui/tasks.md
tests:
  - Format validation — all 40 tasks follow checklist format (checkbox + ID + optional P + optional Story + description with file path)
---

## Prompt

/sp.tasks

Feature: Frontend Implementation Tasks – Todo Web Application (Phase II)

Objective
Break the frontend implementation plan into clear, sequential development tasks for building the Todo application's UI using Next.js 16+, TypeScript, and Tailwind CSS.

Tasks must strictly follow:
/specs/ui/components.md
/specs/ui/pages.md
and the architecture defined in the frontend plan.

[Task Breakdown Requirements: 10 groups — Project Setup, Core Layout, Authentication Pages, Dashboard & Task UI, Task Pages, Reusable Components, API Client, State Management Hooks, Authentication Integration, UI Enhancements]

## Response snapshot

Generated `specs/001-frontend-ui/tasks.md` with **40 tasks** across **8 phases**:

- **Phase 1 – Setup** (T001–T005, 5 tasks): Next.js init, TypeScript, Tailwind, env vars, folder structure
- **Phase 2 – Foundational** (T006–T019, 14 tasks): Types, API client, auth client, middleware, global layout, Toast system, all 5 atomic UI components (Button, Input, Dropdown, Modal, Toast)
- **Phase 3 – US1 Authenticated Task Management P1** (T020–T028, 9 tasks): useAuth, useTasks with optimistic toggle, TaskForm, Navbar, TaskCard, TaskList, Dashboard page shell + Add Task modal + Edit Task modal
- **Phase 4 – US2 New User Registration P2** (T029, 1 task): Signup page
- **Phase 5 – US3 Returning User Authentication P3** (T030, 1 task): Login page
- **Phase 6 – US4 Task Filtering and Sorting P4** (T031–T034, 4 tasks): useTasks filter/sort extension, filter controls, sort dropdown, filtered empty state
- **Phase 7 – US5 User Session Management P5** (T035–T036, 2 tasks): Logout handler, session expiry redirect
- **Phase 8 – Polish** (T037–T040, 4 tasks): Mobile responsive check, password strength indicator, toast audit, quickstart validation

## Outcome

- ✅ Impact: 40 implementation tasks ready for /sp.implement. All organized by user story. MVP is Phase 1+2+3 (US1 only).
- 🧪 Tests: Format validation — all 40 tasks follow `- [ ] T### [P?] [US?] description with file path` format
- 📁 Files: specs/001-frontend-ui/tasks.md
- 🔁 Next prompts: /sp.implement
- 🧠 Reflection: Atomic components placed in Foundational phase (not story phases) because they're used across all stories. Edit task uses modal (not /tasks/[id]/edit route) per spec authority (Constitution V). US4 and US5 depend on US1 — noted in dependency graph.

## Evaluation notes (flywheel)

- Failure modes observed: None — all task mappings were clear from plan.md + spec.md
- Graders run and results (PASS/FAIL): Checklist format — PASS (40/40)
- Prompt variant (if applicable): null
- Next experiment: Verify /sp.implement correctly sequences T006+T007 in parallel before T008 (which depends on auth.ts)
