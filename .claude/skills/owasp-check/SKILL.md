---
name: owasp-check
description: Review this service-tickets project against the OWASP Top 10 2025 checklist in AGENTS.md. Use when the user asks for an OWASP, security or hardening check of the code, a stage, or the whole project, or before a handoff or release.
---

# OWASP Top 10 2025 check

Audit the code against the "Security review" table in `AGENTS.md`. That table defines what each risk means for this project. Read it first; it overrides the generic notes below.

## Scope

- With an argument (a path, folder or `stage`), check only that scope.
- Without one, check the pending git changes; if there are none, check the whole repository.
- Read code and config. Do not run the app, change files or install tools unless the user asks.

## What to check

| Risk | Look for |
| --- | --- |
| A01 Access control | Only the three ticket operations exist. Writable fields are whitelisted (POST: title, description; PATCH: status only). No hidden or debug routes. |
| A02 Misconfiguration | Same-origin Nginx proxy, security headers on real responses, no stack traces or debug output, MySQL not published to the host, web port bound to 127.0.0.1, least-privilege DB user, `synchronize`/`dropSchema` off. |
| A03 Supply chain | Lockfiles committed, `npm ci` in Dockerfiles, pinned image tags, `npm audit` findings reviewed. |
| A04 Cryptography | No secrets in source, frontend bundle, images or logs. Defaults are local-only. TLS required before remote use is documented. |
| A05 Injection | All SQL values bound (no string-built queries), LIKE escapes `%`, `_` and `\`, ORDER BY fixed server-side, no `dangerouslySetInnerHTML` or raw HTML rendering. |
| A06 Insecure design | Body size limit, fixed page size, server-side validation of every input, duplicate-submit guard in the UI. |
| A07 Authentication | No identity by design; lack of user isolation is documented and the demo is not exposed publicly. |
| A08 Integrity | Client cannot set `id`, `created_at` or other server fields; extra properties are rejected; migrations and seed are reviewed and idempotent. |
| A09 Logging | Logs carry request ID, route and status; no bodies, query text or credentials. |
| A10 Exceptional conditions | One error middleware registered last, sanitized 500s, transactions roll back, bounded waits/timeouts, no SQL or stack traces in responses. |

## Report

Write the report in Hebrew; keep code, paths and identifiers in English.

1. One table: risk, status (✅ covered / ⚠️ partial / ❌ missing / ➖ not applicable yet), evidence as `file:line`.
2. Findings ordered by severity, each with the concrete problem and a suggested fix.
3. Limitations: what could not be verified by reading alone (for example headers on live responses, audit output).

Never claim certification or compliance. Report only what you actually checked, and do not fix anything unless the user asks.
