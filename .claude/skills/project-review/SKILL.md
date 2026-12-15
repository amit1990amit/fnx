---
name: project-review
description: Review code in this service-tickets project against the structural and design rules of AGENTS.md (folder placement, dependency injection, layering, test coverage presence, risky patterns). Use when the user asks for a code review, project review, or rule check of the diff, a stage, or a path. Does not verify runtime behavior; that belongs to tests.
---

# Project review

Review against AGENTS.md rules that tests cannot catch. Do not re-verify behavior that tests cover (validation boundaries, HTTP codes, error bodies, UI interactions); only check that such tests exist.

## Scope

- Default: the current git diff (staged, unstaged and untracked files under `backend/`, `frontend/`, `e2e/`, compose files).
- If the user gives a path or stage, review only that.
- Read AGENTS.md first. Report only, never edit files.

## Checklist

### 1. Structure and placement
- Each file sits in its designated flat folder (`controllers/`, `dto/`, `models/`, `services/`, `repositories/`, `entities/`, `errors/`, `validation/`, `infrastructure/...`; frontend `api/`, `hooks/`, `components/<Name>/`, `validation/`, `format.ts`).
- No `modules/`, `features/` or per-feature folders. No empty folders.
- Nothing under `src/generated/` edited by hand (compare with tsoa output if in doubt).

### 2. Layering and dependency injection
- Controllers: tsoa decorators, delegate to injected service, map to explicit response fields. No `new TicketsService`, no repository or DataSource access.
- Service: no Express types, HTTP codes, or DB client/TypeORM imports. Depends on `TicketsRepository` interface only.
- Repository: TypeORM only in `TypeOrmTicketsRepository`; transactions use the provided manager.
- Entity decorators only in `entities/`; DTOs and models free of TypeORM.
- Dependencies constructed only in `infrastructure/di/ioc.ts`; constructor params `private readonly`; fresh controller per request; unknown registrations fail.
- One DataSource per process; app creation separate from port binding.

### 3. Design simplicity
- Validation lives in `validation/` (backend and frontend), not scattered in controllers/components.
- Single axios instance in `frontend/src/utils/httpClient.ts`; frontend does not import backend code.
- No mapper layer, generic base repository, Redux, extra DI framework, prebuilt UI library, Koa/NestJS.
- Error handler registered last; domain errors translated only at the HTTP boundary.

### 4. Test presence (not behavior)
- Every new rule, field, endpoint, hook or component has a colocated or integration test touching it.
- Flag missing coverage named in AGENTS.md "Verification and handoff" for the changed area.

### 5. Risky patterns
- SQL built by string concatenation/template with values; unescaped LIKE input.
- `dangerouslySetInnerHTML`, rendering raw error/HTML text.
- Logging request bodies, query text, credentials or stack traces to clients.
- `synchronize: true` or `dropSchema: true`; secrets in source or frontend bundle.
- Automatic mutation retries; swallowed exceptions; success returned on failure.

## Output

Write in Hebrew. Group by severity: חמור, בינוני, הערה. For each finding give `file:line`, the issue, the AGENTS.md rule it breaks, and a short fix suggestion. End with a list of areas checked and anything skipped. If nothing is found, say so plainly.
