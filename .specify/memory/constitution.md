<!-- SYNC IMPACT REPORT
Version change: [template/0.0.0] → 1.0.0 (MINOR: first full instantiation from template)
Modified principles:
  [PRINCIPLE_1_NAME] → I. Spec-First Development
  [PRINCIPLE_2_NAME] → II. Agentic Development
  [PRINCIPLE_3_NAME] → III. Iterative Refinement
  [PRINCIPLE_4_NAME] → IV. Separation of Concerns
  [PRINCIPLE_5_NAME] → V. Single Source of Truth
  [PRINCIPLE_6_NAME] → removed (user specified 5 principles)
Added sections: Technology Stack, Mandatory Workflow, API & Security Standards, Success Criteria
Removed sections: [SECTION_2], [SECTION_3] placeholders replaced with project-specific sections
Templates:
  ✅ .specify/templates/plan-template.md — Constitution Check gate aligns with 5 principles
  ✅ .specify/templates/spec-template.md — mandatory sections (FR, SC) align with spec-first principle
  ✅ .specify/templates/tasks-template.md — phase structure matches Mandatory Workflow order
Deferred TODOs: none
-->

# Hackathon Todo – Phase II Constitution

## Core Principles

### I. Spec-First Development

All work MUST begin with a specification in `/specs` before any implementation begins.
No code may be written without a corresponding, approved spec.
This ensures all development is intentional, reviewable, and traceable to user intent.

- Specs MUST exist before any file under `frontend/` or `backend/` is created.
- Every spec MUST include Functional Requirements, Acceptance Scenarios, and Success Criteria.
- Unapproved specs MUST NOT proceed to `/sp.plan`.

### II. Agentic Development

All implementation code MUST be produced through the agent workflow. Manual coding
outside the defined process is not allowed. Agents are the sole authors of implementation
artifacts; humans author specifications and approve outputs.

- Workflow: `/sp.specify → /sp.plan → /sp.tasks → /sp.implement`
- Any code found outside this pipeline MUST be traced to a spec or removed.
- Agent outputs that do not match the spec MUST trigger a spec refinement, not a manual fix.

### III. Iterative Refinement

If generated output is incorrect or incomplete, the specification MUST be refined rather
than editing generated code directly. All corrections flow back through the spec-driven
pipeline to maintain a coherent source of truth.

- Manual edits to generated code are prohibited unless explicitly approved as a hotfix.
- Every hotfix MUST be back-propagated into the relevant spec within one iteration.
- Refinement cycles are expected and desirable; they improve spec quality over time.

### IV. Separation of Concerns

Frontend, backend, database, and specifications MUST remain clearly separated within the
monorepo. Cross-layer concerns MUST be explicitly documented in API contracts and specs
before implementation begins.

- `frontend/` MUST NOT contain business logic or direct database access.
- `backend/` MUST NOT embed UI rendering or frontend-specific logic.
- Shared contracts (API schemas, JWT claims) MUST be defined in `specs/api/`.
- Database schemas MUST be defined in `specs/database/` before any ORM model is generated.

### V. Single Source of Truth

Specifications inside `/specs` are the authoritative source for system behavior.
Any divergence between spec and implementation is treated as a spec deficiency —
fix the spec, then regenerate the affected implementation.

- `/specs` is read-only to agents during implementation; only `/sp.specify` and `/sp.plan`
  may write to it.
- Conflicts between spec and code are resolved by updating the spec and re-running
  `/sp.implement`.
- PHR records in `history/prompts/` provide the audit trail for all spec decisions.

## Technology Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Frontend   | Next.js 16+, TypeScript, Tailwind CSS           |
| Auth       | Better Auth (frontend), JWT (backend)           |
| Backend    | FastAPI (Python)                                |
| ORM        | SQLModel                                        |
| Database   | Neon Serverless PostgreSQL                      |
| Monorepo   | Single repository, separated by layer           |

**Repository structure**:

```
hackathon-todo/
├── specs/
│   ├── features/
│   ├── api/
│   ├── database/
│   └── ui/
├── frontend/
└── backend/
```

All specs MUST exist under `/specs` before corresponding code is created under
`/frontend` or `/backend`.

## Mandatory Workflow

All feature development MUST follow this exact sequence — skipping or reordering
steps is not permitted:

1. `/sp.specify` — define feature specification
2. `/sp.plan` — generate architecture and implementation strategy
3. `/sp.tasks` — break work into testable, dependency-ordered tasks
4. `/sp.implement` — generate the implementation via agents

## API & Security Standards

- All endpoints MUST be RESTful under base path `/api/`
- All endpoints MUST require a valid JWT Bearer token
- JWT tokens MUST contain `user_id`, be signed with a shared secret, and expire automatically
- Backend MUST verify JWT before processing any request; unauthorized requests MUST return HTTP 401
- All database queries MUST filter by `user_id` to enforce user isolation
- Secrets MUST come from environment variables; hardcoding credentials is prohibited

**Core task endpoints**:

```
GET    /api/{user_id}/tasks
POST   /api/{user_id}/tasks
GET    /api/{user_id}/tasks/{id}
PUT    /api/{user_id}/tasks/{id}
DELETE /api/{user_id}/tasks/{id}
PATCH  /api/{user_id}/tasks/{id}/complete
```

**Primary database tables**: `users`, `tasks`

**tasks table MUST include**: `id`, `user_id`, `title`, `description`, `completed`,
`created_at`, `updated_at`

## Success Criteria

The project is complete when ALL of the following are independently verifiable:

- [ ] Users can register and log in via Better Auth
- [ ] JWT authentication secures all API endpoints
- [ ] Users can perform full task CRUD (create, read, update, delete, mark complete)
- [ ] Tasks persist in Neon PostgreSQL via SQLModel ORM
- [ ] Users can only access their own tasks (user isolation enforced at query level)
- [ ] Frontend UI is responsive and professional (Next.js App Router, Tailwind CSS)
- [ ] All functionality was implemented exclusively via specs and agents

## Governance

This constitution supersedes all other practices and informal guidelines for
the Hackathon Todo Phase II project.

**Amendment procedure**:
1. Write a rationale describing the change and its scope of impact.
2. Increment version per semantic versioning:
   - MAJOR: principle removal or backward-incompatible redefinition
   - MINOR: new principle, new section, or material expansion
   - PATCH: clarification, wording refinement, typo fix
3. Run the consistency propagation checklist against all templates.
4. Record the amendment in `history/prompts/constitution/` as a PHR.

**Compliance**: All generated artifacts, PRs, and agent outputs MUST comply with
these principles. Complexity beyond the minimum required MUST be justified
against the Separation of Concerns and Spec-First principles.

**Version**: 1.0.0 | **Ratified**: 2026-03-05 | **Last Amended**: 2026-03-05
