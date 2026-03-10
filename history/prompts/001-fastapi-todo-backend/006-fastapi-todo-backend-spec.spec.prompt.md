---
id: 006
title: FastAPI Todo Backend Spec Generation
stage: spec
date: 2026-03-06
surface: agent
model: claude-sonnet-4-6
feature: 001-fastapi-todo-backend
branch: 001-fastapi-todo-backend
user: User
command: /sp.specify
labels: ["spec","backend","fastapi","todo","auth","task-management"]
links:
  spec: specs/001-fastapi-todo-backend/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-fastapi-todo-backend/spec.md
  - specs/001-fastapi-todo-backend/checklists/requirements.md
  - history/prompts/001-fastapi-todo-backend/006-fastapi-todo-backend-spec.spec.prompt.md
tests:
  - none
---

## Prompt

Create the backend specification for a production-grade Todo Web Application that integrates with the already implemented Next.js frontend.

Project Context

Frontend already completed using Next.js (App Router), TypeScript, Tailwind

Frontend expects APIs defined in NEXT_PUBLIC_API_URL

Authentication handled with Better Auth

Database is Neon PostgreSQL

Backend framework: FastAPI (Python)

Goal: clean full-stack architecture with clear separation of concerns

Environment variables available:

NEON_DB_URL=postgresql://...
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000

Backend Objectives

Design a secure, scalable FastAPI backend that integrates seamlessly with the existing frontend.

The backend must provide:

1. Authentication

Use Better Auth server integration

Capabilities:

User signup

User login

Session validation

Secure cookie/JWT handling

Logout

Middleware for authenticated routes

2. Task Management API

Authenticated users manage personal tasks.

Each task contains:

id (UUID)

user_id

title

description

completed

priority (low | medium | high)

due_date

created_at

updated_at

Required endpoints:

POST /tasks
GET /tasks
GET /tasks/{id}
PATCH /tasks/{id}
DELETE /tasks/{id}
PATCH /tasks/{id}/toggle

Rules:

Only task owner can access their tasks

Validate input using Pydantic

Return clean JSON responses

3. Database Layer

Use:

PostgreSQL (Neon)

SQLAlchemy 2.0

Alembic migrations

Tables:

users

tasks

Relations:

users 1 → many tasks

4. Backend Architecture

Design a clean modular structure:

backend/
app/
api/
auth/
core/
db/
models/
schemas/
services/
repositories/

Key principles:

separation of API, business logic, and data layer

dependency injection

reusable services

5. Security

Include:

CORS configured for frontend

input validation

authentication middleware

environment variable configuration

secure password handling

proper error responses

6. Integration With Frontend

Ensure API responses match frontend expectations.

Frontend uses:

Authorization token from Better Auth

API base URL from .env

Design backend so frontend features already implemented work without modification:

login

signup

dashboard task list

create task

edit task

delete task

toggle completion

7. Developer Experience

Include

## Response snapshot

Created spec at `specs/001-fastapi-todo-backend/spec.md` with:
- 3 prioritized user stories: Secure Account Access (P1), Personal Task Management (P2), Task List Browsing with Pagination/Filtering (P3)
- 25 functional requirements covering auth (FR-001–006), task CRUD (FR-007–015), browsing (FR-016–018), security (FR-019–022), and frontend integration (FR-023–025)
- 3 key entities: User, Task, Session
- 10 measurable success criteria (SC-001–010)
- Comprehensive edge cases covering validation, ownership, expiry, concurrency
- Assumptions section documenting all defaults
- Checklist at `specs/001-fastapi-todo-backend/checklists/requirements.md` — all items pass
- Branch: `001-fastapi-todo-backend`

## Outcome

- ✅ Impact: Complete backend specification ready for `/sp.plan` — all 25 requirements are testable, no clarifications needed, frontend integration constraints explicitly captured
- 🧪 Tests: none (spec stage)
- 📁 Files: specs/001-fastapi-todo-backend/spec.md, specs/001-fastapi-todo-backend/checklists/requirements.md
- 🔁 Next prompts: /sp.plan, /sp.clarify (optional)
- 🧠 Reflection: Feature description was highly detailed; abstracted implementation specifics (FastAPI, SQLAlchemy, Alembic) into technology-agnostic requirements while preserving all behavior constraints. No clarifications needed — all decisions had clear reasonable defaults.

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): checklist validation PASS (all 14 items)
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): run /sp.plan to produce architecture and API contract
