---
name: verify-handoff
description: Run the full verification of this service-tickets project (lint, typecheck, build, unit, integration, e2e, Compose smoke test) and write a factual Hebrew report to docs/verification.md. Use when the user asks to verify the project, prepare the handoff, check that everything works, or produce a verification report.
---

# Verify handoff

Prove the project works by running the real commands and reporting only what actually ran. Never mark a skipped or failed step as passing. Never fix code during this skill; report failures and stop there.

## Safety

- Never run `docker compose down -v` or anything that deletes the demo `mysql-data` volume. The only volume this skill may delete is `service-tickets-verify_mysql-data`, which it created itself (step 4).
- Never write to the demo database. Smoke and persistence checks run in the separate Compose project `service-tickets-verify`.
- Stop only containers this skill started. Leave the demo stack running if it was already running before.
- Run long steps in the background and wait for them; do not poll in tight loops.

## Steps

Run from the repository root. Record for each step: command, result (עבר / נכשל / דולג), duration and a one-line reason for any failure or skip.

1. **Static checks** (local Node, if `node_modules` exist; otherwise run `npm ci` first in that package):
   - `npm run lint` and `npm run typecheck` in `backend/` and `frontend/`.
   - `npm run build` in `backend/` and `frontend/`.
   - `npm test` in `backend/` (unit) and `frontend/` (React).
2. **Integration tests** (disposable MySQL, never the demo DB):
   - `docker compose -f compose.test.yaml run --rm --build backend-test`
   - `docker compose -f compose.test.yaml run --rm --build frontend-test`
   - `docker compose -f compose.test.yaml down`
3. **Browser tests** (isolated stacks):
   - `docker compose -f compose.e2e.yaml run --rm --build playwright`
   - `docker compose -f compose.e2e.yaml down`
4. **Smoke test** on a fresh copy of the real `compose.yaml`, in its own project and volume, so the demo stack and its data are never touched:
   - First check that the volume `service-tickets-verify_mysql-data` does not exist; if it does, delete it (it is left over from an earlier run of this skill).
   - `WEB_PORT=8090 docker compose -p service-tickets-verify up --build -d`, then wait until `http://localhost:8090` answers (bounded wait, up to ~3 minutes).
   - `GET http://localhost:8090/` returns HTML with `lang="he"` and `dir="rtl"`.
   - `POST /api/tickets/search` with `{"page":1}`, `{"page":2}` and `{"page":3}` returns 200, `total` 25 and 10/10/5 items.
   - `GET /api/openapi.json` lists exactly the three operations `POST /tickets/search`, `POST /tickets`, `PATCH /tickets/status`; `GET /api/docs/` returns 200.
5. **Persistence** in the same verify project:
   - `POST /api/tickets` creates a ticket (expect 201), and `PATCH /api/tickets/status` changes the status of another ticket (expect 200). Record both ids.
   - `docker compose -p service-tickets-verify down` (no `-v`), then `WEB_PORT=8090 docker compose -p service-tickets-verify up -d` and wait again.
   - Verify that the new ticket still exists with the same `created_at`, the changed status was kept, `total` is 26, and the `migrate` log says the seed was skipped.
   - Clean up: `docker compose -p service-tickets-verify down`, then `docker volume rm service-tickets-verify_mysql-data`.
6. Run `git rev-parse --short HEAD` (or note "לא קיים commit") and `docker compose version` for the report header.

## Report

Write `docs/verification.md` in Hebrew (overwrite the previous one):

- Header: date, commit, Docker Compose version, OS.
- Table: שלב | פקודה | תוצאה | משך | הערה.
- Summary line: X עברו, Y נכשלו, Z דולגו.
- Failures: the relevant error lines (trimmed, no secrets), and the likely area.
- Known limitations copied from what was not checked.

Then tell the user in Hebrew the summary, link the report, and ask whether to add a link to it from README.md. Make sure `docs/verification.md` is not ignored by `.gitignore` (it is meant to be committed), but test outputs such as `playwright-report/` and `test-results/` stay ignored.
