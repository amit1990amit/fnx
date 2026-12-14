---
name: verify-handoff
description: Run the full verification of this service-tickets project (lint, typecheck, build, unit, integration, e2e, Compose smoke test) and write a factual Hebrew report to docs/verification.md. Use when the user asks to verify the project, prepare the handoff, check that everything works, or produce a verification report.
---

# Verify handoff

Prove the project works by running the real commands and reporting only what actually ran. Never mark a skipped or failed step as passing. Never fix code during this skill; report failures and stop there.

## Safety

- Never run `docker compose down -v` or anything that deletes the `mysql-data` volume.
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
4. **Demo smoke test**:
   - `docker compose up --build -d`, then wait until `http://localhost:8080` answers (bounded wait, up to ~3 minutes).
   - `GET http://localhost:8080/` returns HTML.
   - `GET /api/tickets` returns 200 with `total`; pages 1/2/3 return 10/10/5 items **only if** total is 25 (fresh seed). If total differs, record "נתונים קיימים, לא seed נקי" instead of failing.
   - `GET /api/openapi.json` lists the three operations; `GET /api/docs/` returns 200.
   - Do not create or modify tickets in the demo DB.
5. Run `git rev-parse --short HEAD` (or note "לא קיים commit") and `docker compose version` for the report header.

## Report

Write `docs/verification.md` in Hebrew (overwrite the previous one):

- Header: date, commit, Docker Compose version, OS.
- Table: שלב | פקודה | תוצאה | משך | הערה.
- Summary line: X עברו, Y נכשלו, Z דולגו.
- Failures: the relevant error lines (trimmed, no secrets), and the likely area.
- Known limitations copied from what was not checked.

Then tell the user in Hebrew the summary, link the report, and ask whether to add a link to it from README.md. Make sure `docs/verification.md` is not ignored by `.gitignore` (it is meant to be committed), but test outputs such as `playwright-report/` and `test-results/` stay ignored.
