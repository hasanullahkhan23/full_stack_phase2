---
id: 007
title: FastAPI Todo Backend Architecture Plan
stage: plan
date: 2026-03-06
surface: agent
model: claude-sonnet-4-6
feature: 001-fastapi-todo-backend
branch: 001-fastapi-todo-backend
user: User
command: /sp.plan
labels: ["plan","backend","fastapi","sqlmodel","better-auth","neon","architecture"]
links:
  spec: specs/001-fastapi-todo-backend/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-fastapi-todo-backend/plan.md
  - specs/001-fastapi-todo-backend/research.md
  - specs/001-fastapi-todo-backend/data-model.md
  - specs/001-fastapi-todo-backend/quickstart.md
  - specs/001-fastapi-todo-backend/contracts/auth-contract.md
  - specs/001-fastapi-todo-backend/contracts/tasks-contract.md
  - history/prompts/001-fastapi-todo-backend/007-fastapi-todo-backend-architecture-plan.plan.prompt.md
tests:
  - none (plan stage)
---

## Prompt

Create a complete technical architecture plan for the FastAPI Todo Backend that integrates with the existing Next.js frontend.

Project context:
- Frontend is already implemented using Next.js.
- Backend must be built using FastAPI.
- Database: Neon PostgreSQL.
- Authentication must work with the existing Better Auth configuration used by the frontend.
- Environment variables are already defined:
  - NEON_DB_URL
  - BETTER_AUTH_SECRET
  - BETTER_AUTH_URL=http://localhost:3000

The plan must include:

1. Backend Architecture - Recommended FastAPI project structure
2. Database Design - PostgreSQL schema for Users and Tasks
3. API Design - REST endpoints compatible with the existing frontend
4. Authentication Strategy - Integration with Better Auth session/token model
5. Frontend Integration - CORS configuration, expected API base URL
6. Security Considerations - Password hashing, input validation, ownership checks
7. Performance & Scalability - Pagination strategy, query optimization, async DB access
8. Developer Experience - Local development setup, example .env, API docs

Goal: Produce a production-ready backend architecture plan for /sp.implement.

## Response snapshot

Generated 6 artifacts:

**plan.md**: Full implementation plan with Technical Context, Constitution Check (all 5 gates PASS), Architecture Decisions (8 decisions), source code structure, security model, and implementation phases A–D.

**research.md**: 8 research decisions documented with rationale and alternatives:
- Decision 1: Better Auth protocol implemented natively in Python (no Node.js sidecar)
- Decision 2: SQLModel ORM (per constitution)
- Decision 3: Opaque session tokens stored in PostgreSQL `session` table
- Decision 4: `/api/{user_id}/tasks` endpoint pattern (verified against frontend code)
- Decision 5: Client-side filtering (frontend fetches all tasks, filters locally)
- Decision 6: `PUT` for task update (frontend uses PUT, not PATCH)
- Decision 7: bcrypt via passlib, work factor 12
- Decision 8: `backend/app/` modular structure

**data-model.md**: 3 tables (`user`, `session`, `task`) with field specs, indexes, validation rules, JSON serialization format, and Alembic migration strategy.

**contracts/auth-contract.md**: Exact HTTP protocol for 4 Better Auth endpoints with request/response shapes, cookie specification, error formats.

**contracts/tasks-contract.md**: 5 task endpoints (GET list, POST create, PUT update, DELETE, PATCH toggle) with exact JSON shapes matching frontend's `types/task.ts`.

**quickstart.md**: Developer setup in 8 steps; env var reference; project structure; troubleshooting guide; API docs URLs.

Agent context (CLAUDE.md) updated with Python 3.11+, FastAPI, SQLModel, asyncpg stack.

## Outcome

- ✅ Impact: Complete technical architecture ready for /sp.tasks — all contracts derived from frontend source code analysis, zero frontend changes needed
- 🧪 Tests: none (plan stage)
- 📁 Files: plan.md, research.md, data-model.md, quickstart.md, contracts/auth-contract.md, contracts/tasks-contract.md
- 🔁 Next prompts: /sp.tasks, /sp.implement
- 🧠 Reflection: Key insight from frontend code analysis: NEXT_PUBLIC_AUTH_URL points to port 8000 (FastAPI), meaning Better Auth client sends auth requests to FastAPI. Natively implementing Better Auth's HTTP protocol in Python eliminates Node.js dependency. Frontend uses PUT (not PATCH) for task updates and fetches all tasks without pagination — both directly verified from source.

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): Constitution Check PASS (all 5 principles)
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): run /sp.tasks to generate dependency-ordered implementation tasks
