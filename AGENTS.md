# Service tickets | AI implementation guide

Read this file before editing. Inspect the repository and preserve existing user changes. Implement a working application in small, testable stages. Explain decisions and results in Hebrew. Write code and identifiers in English. Ask about genuine conflicts before changing scope.

## Architecture and folder rules

Use strict TypeScript. Use MySQL with TypeORM as the only ORM and mysql2 as its driver. Build the API with Node.js, tsoa and Swagger UI. Use Express 5 only as the HTTP host for generated routes. Exclude Koa, NestJS and their adapters. Keep separate frontend and backend packages and lockfiles. Group by responsibility in flat folders. Place each file in its designated folder. Create folders only when used.

### Backend

Use flat folders directly under `backend/src/`. Do not add a `modules/` or per-feature folder.

| Folder | Files and ownership |
| --- | --- |
| controllers/ | TicketsController.ts declares the three tsoa operations, HTTP codes and response types. Every request parameter arrives as a JSON body DTO. Copy the accepted DTO fields into a model class from models/ with `new` and pass only that model to the injected service; never pass a DTO to the service and declare no standalone mapping functions. Map results to explicit response fields there; no separate mapper layer. |
| dto/ | CreateTicketDto.ts, ListTicketsQueryDto.ts, UpdateTicketStatusDto.ts, TicketResponseDto.ts, TicketPageDto.ts and ApiErrorDto.ts. One public transport shape per file. |
| models/ | Ticket.ts and TicketStatus.ts define application data independent of HTTP and TypeORM. CreateTicketModel.ts, ListTicketsModel.ts and UpdateTicketStatusModel.ts are the input model classes the controller builds and the service receives, one class per file. |
| services/ | TicketsService.ts owns creation rules, listing and status changes. No Express request, HTTP codes or database client. |
| repositories/ | TicketsRepository.ts defines the persistence interface using application types only. TypeOrmTicketsRepository.ts implements it and owns ticket queries and transactions; it maps rows with functions/ticketMapping.ts. |
| entities/ | TicketEntity.ts defines the TypeORM table mapping. Keep entity decorators out of DTOs and domain models. |
| errors/ | Domain errors (validation failure, ticket not found). |
| validation/ | TicketValidation.ts holds pure normalization and business validation called by the service. |
| interfaces/ | Object shapes used outside dto/ and models/, one interface per file: AppConfig.ts, DatabaseConfig.ts, AppOptions.ts, AppDependencies.ts, DemoTicket.ts and NormalizedListQuery.ts. |
| types/ | Type aliases and unions: env.ts, di.ts, logging.ts and ticketFields.ts. |
| functions/ | Helper functions grouped by topic, one file per topic: env.ts, startupError.ts, log.ts, sleep.ts, httpRequest.ts, httpErrors.ts, tsoaFields.ts, ticketStatus.ts, codePoints.ts, likePattern.ts and ticketMapping.ts. |
| classes/ | Helper classes, one per file: ConfigError.ts, UnsupportedMediaTypeError.ts and ControllerContainer.ts (the tsoa container adapter; ioc.ts keeps the registrations). |

Implementation files (config, composition root, app factory, middleware, seed, validation, repositories, entry points) hold only their own logic: they declare no standalone interface or type alias and no module-level helper function or helper class, and import them from interfaces/, types/, functions/ or classes/. Controllers, services, repositories, entities, models, DTOs and domain errors keep their designated folders. Closures that use a function's own local state stay inside it.

Shared backend locations are relative to `backend/`.

| Folder | Responsibility |
| --- | --- |
| src/infrastructure/http/ | Express app factory, router mounting and Swagger UI setup. Separate app creation from binding a port. |
| src/infrastructure/http/middleware/ | Error boundary, request IDs, payload limits and safe request logging. |
| src/infrastructure/database/ | data-source.ts defines the TypeORM DataSource for MySQL. Initialize before serving requests and destroy on shutdown. |
| src/infrastructure/config/ | Read and validate environment variables at startup. |
| src/infrastructure/di/ | ioc.ts exports the tsoa container adapter. Keep dependency construction here. |
| src/generated/ | Machine-generated routes and OpenAPI output. Never edit generated files manually. |
| src/infrastructure/database/migrations/ | Versioned TypeORM migrations for tables and indexes. Keep synchronize and dropSchema disabled. |
| src/infrastructure/database/seed/ | Idempotent MySQL demo seed using the TypeORM transaction manager. |
| test/integration/ | API tests against a separate MySQL instance. |

### Constructor dependency injection

Use a small typed composition root. Configure `routes.iocModule` in backend/tsoa.json to point to `src/infrastructure/di/ioc`. Export `iocContainer` with a typed get method compatible with the installed tsoa version. Register explicit factories for controller classes. Fail clearly for unknown registrations. No extra DI framework is needed for one feature.

- Create one TypeORM DataSource per process. Inject it into TypeOrmTicketsRepository. Use getRepository(TicketEntity) for ordinary queries and only the provided transactional manager inside transaction callbacks. Inject that repository through the TicketsRepository interface into TicketsService. Inject TicketsService into TicketsController. Create a fresh controller per request because response headers and status can be mutable. Stateless services and repositories can be reused.
- Declare constructor dependencies as private readonly parameters. Never instantiate the service inside a controller or a concrete repository inside a service. Only the composition root resolves dependencies. Keep request data in method arguments.
- Unit-test TicketsService with a fake TicketsRepository, without Express, the container or MySQL. Verify invalid input never reaches persistence. Test the real container through HTTP and check that a 201 response cannot affect a later list request.

### tsoa and Swagger

- Set `routes.middleware` to `express`, select OpenAPI 3 and enable `noImplicitAdditionalProperties: "throw-on-extras"`. Use tsoa decorators and typed DTOs as the source for validation, routes and API documentation. Document allowed statuses, input constraints, examples and errors. Set `routes.bodyCoercion` to false so JSON types are enforced as sent.
- Run `tsoa spec-and-routes` before compilation and integration tests. Regenerate on controller or DTO changes. Register generated routes on the Express router exactly once. Ensure /api appears once in effective URLs. Do not handwrite parallel ticket routes.
- Use Express JSON body parsing before generated routes. Route every failure to one Express error middleware registered last. Map tsoa ValidateError to sanitized 400 field errors. Preserve application 404s and handle malformed JSON safely.
- Serve the generated spec at /api/openapi.json and Swagger UI at /api/docs/ using local swagger-ui-dist assets through Express. Include both in the runtime image. Verify through the web proxy that the UI loads, all three operations match the HTTP contract and Try it out works. Restrict docs to the local demo. Include links in README.
- References for implementation are [tsoa middleware support](https://tsoa-community.github.io/reference/index.html) and [tsoa dependency injection](https://tsoa-community.github.io/docs/di.html).

### Frontend

Use React, Vite, TanStack Query v5 and CSS Modules. Use flat folders directly under frontend/src/, without a features/ folder.

| Path | Responsibility |
| --- | --- |
| main.tsx, App.tsx | Providers and page composition. |
| api/ | The ticket requests only: tickets.ts builds the typed requests and sends them through the shared axios instance, typing success bodies with axios generics (no backend imports). No screen rules or display calculations. |
| environment/ | env.ts exports ENV, the runtime configuration checked by functions/env.ts. Its values come from public/environment/env.js, which index.html loads before the bundle and deploy tooling replaces per environment; public values only. |
| utils/ | httpClient.ts is the one axios instance: JSON headers, timeout and interceptors that classify failures. Its helpers live in functions/http.ts and functions/apiErrors.ts, ApiError in classes/. |
| enums/ | TicketStatus.ts and ApiErrorKind.ts as `as const` objects with a derived union type, so values stay the JSON strings. |
| interfaces/ | Object shapes: API types aligned with OpenAPI (Ticket.ts), the list query (TicketListQuery.ts) and the runtime configuration (RuntimeEnv.ts). Component props live here too, one `<Component>Props.ts` per component, imported by the component. |
| types/ | Type aliases and unions: http.ts, ticketForm.ts, queryKeys.ts and global.d.ts (window.__ENV__). Hooks and components declare no local type aliases. |
| functions/ | Helper functions grouped by topic: apiErrors.ts, http.ts (axios instance helpers), env.ts (runtime configuration check), numbers.ts, ticketStatus.ts, format.ts (date and description display), codePoints.ts, aria.ts, ticketList.ts (page count, query comparison, empty-page fallback, replacing a saved ticket in a page, list request body), queryClient.ts (query client defaults), queryKeys.ts (query key builders and cached list matching) and validationContract.ts (shared validation contract test input). Components, hooks and api files import them and declare no module-level helpers. |
| classes/ | Helper classes, one per file: ApiError.ts. |
| hooks/ | List queries and mutations (useTickets.ts), list screen state (useTicketListView.ts) and creation form state (useTicketForm.ts). |
| components/ | PageHeader, TicketSearch, TicketList, TicketTable, StatusSelect, Pagination, CreateTicketForm, FormField and ErrorMessage each get a folder with component, CSS module and tests. TicketList is the list panel (error, loading and empty states, table and paging). TicketTableHeader and TicketTableItem are internal parts of TicketTable: they live in its folder, share its CSS module and are tested through it. |
| validation/ | Pure form validation and boundary tests. |
| constants/ | Fixed values, one file per topic: ticketForm.ts (title and description limits, messages, field order, empty form), searchForm.ts (search limit and message), ticketList.ts (initial list query), http.ts (request timeout) and fieldValidators.ts (field-to-validator map). |
| format.ts | Hebrew status labels. Date and description formatting live in functions/format.ts. |

Keep compose.yaml, README.md, .env.example and this guide at the root. Put browser scenarios in e2e/. Colocate unit tests with source. Avoid generic base repositories, Redux and extra services for this screen.

- Keep draft filters and form state local. Use a list key containing applied search, status and page. Forward the query AbortSignal to the axios request. Cancel obsolete reads and invalidate ticket lists after successful writes, including creation when already on unfiltered page 1. Keep pending status per ID. Disable automatic mutation retries.
- Work in order through infrastructure and seed, API and integration tests, UI and interaction tests, then browser checks and documentation. At each stage briefly explain changed files, why the approach fits, how to verify it and any remaining issue. Continue when checks pass.

## Product contract

Build one Hebrew service-ticket screen. The supplied assignment governs behavior. The implementation choices below are project conventions. Keep this small enough to explain in an interview. Exclude login, users, customers, assignments, comments, attachments, notifications, deletion, content editing, reports and detail screens.

### Layout and accessibility

- Set HTML lang="he" dir="rtl". Use native elements and handwritten CSS. No prebuilt UI components, including MUI. Match the reference structure, with freedom over spacing, fonts and colors.
- Heading ״פניות שירות״, full-width search bar, then a narrow ״פנייה חדשה״ form on the right and a wider table on the left. Stack on small screens. Keep the form mounted through list errors and loading.
- Table columns in RTL order are מספר, כותרת, תאריך יצירה, סטטוס. Show description under the title, with a dash for absent or blank text. Wrap long text. Display dates as DD/MM/YYYY in Israel time.
- Use associated labels, visible keyboard focus, aria-describedby for field errors, live feedback and a distinct accessible name per status selector including the ticket ID.

### HTTP and persistence

Use JSON under /api. Send every request parameter in a JSON body: no GET operations and no path or query parameters. Return only the five public fields. Example response for a single ticket

```json
{"id":104,"title":"חשבונית חסרה","description":null,"status":"open","created_at":"2026-11-16T10:00:00.000Z"}
```

| Method and path | Accepted input | Success |
| --- | --- | --- |
| POST /api/tickets/search | JSON body with optional page (default 1), search and status | 200 with {items, page, pageSize, total} |
| POST /api/tickets | Required title and optional description string | 201 with saved ticket |
| PATCH /api/tickets/status | JSON body with only id and status | 200 with updated ticket |

- Use a positive auto-increment integer ID, VARCHAR(100) title, nullable TEXT description, constrained status defaulting to open, and a server-generated UTC creation timestamp with millisecond precision. Use utf8mb4. Add an index on (created_at, id). Keep creation time immutable.
- Validate at runtime. Reject unknown properties, invalid types, unsupported statuses and nonpositive or unsafe integer IDs/pages. Bound offsets safely. Map errors to {code, message, fieldErrors?}. Return 400 for invalid input, 404 for a missing update target and a generic 5xx for unexpected failures.
- Trim title before checking 3–100 Unicode code points. Check raw description up to 2,000 code points, normalize missing or whitespace-only descriptions to null. Mirror these rules in the browser and show errors beside fields, including server validation failures.
- Filter on the server before paging. Match a literal Hebrew substring in title only. Treat %, _ and backslash literally. Combine with status using AND. Empty search and omitted status impose no restriction. Apply identical predicates to count and rows. ORDER BY created_at DESC, id DESC. Fixed LIMIT 10. Return an empty array for an out-of-range page so the UI can recover.

### Mandatory validation on both sides

Validate every operation before sending it and again on the server, including direct calls from Swagger. The browser provides feedback. The API enforces the contract independently. TypeScript alone cannot validate runtime input.

| Input | Browser | API |
| --- | --- | --- |
| Title | Trim, count Unicode code points and require 3–100. | Require a string, trim before length checks and persist the trimmed value. Avoid generated raw-length constraints that reject valid padded titles. |
| Description | Allow empty, check raw length up to 2,000 code points. | Accept omission or a string only. Check length before blank normalization. Reject explicit null in requests. |
| Search and filter | Allow empty search and omit the all-statuses option. Allow short partial searches. | Require JSON strings when supplied. Allow only the three status values. Never apply title creation limits to search. |
| Page and ticket ID | Only send positive safe integers. Disable impossible navigation. | Require JSON integers (no numeric text), then integer range and offset safety. |
| Status change | Only send the ticket id and the selected allowed status. | Require exactly the body fields id and status, with a valid id and enum value. Reject attempts to change other fields. |

Use Array.from(value).length consistently for code points. Avoid relying on HTML maxlength alone. Validate on blur and submit, then revalidate previously invalid fields on edit. Block invalid requests, display all relevant Hebrew messages, set aria-invalid and focus the first invalid field on submit. Clear only corrected errors. Keep unrelated fields and draft text intact.

### Centralized error handling

Place domain errors in backend/src/errors/, the public ApiErrorDto in backend/src/dto/ and the Express error handler in backend/src/infrastructure/http/middleware/. Register it after all routes, as Express requires; body-parser and route errors all reach it. Translate domain failures at the HTTP boundary. Never swallow exceptions or return success on failure.

Example HTTP 400 response

```json
{
  "code": "VALIDATION_ERROR",
  "message": "יש לתקן את השדות המסומנים",
  "fieldErrors": {"title": "הכותרת חייבת להכיל בין 3 ל־100 תווים"}
}
```

- Normalize tsoa paths to public field names. Include fieldErrors only for known fields. Map invalid input to 400 VALIDATION_ERROR, malformed JSON to 400 INVALID_JSON, missing tickets to 404 TICKET_NOT_FOUND, oversized bodies to 413 PAYLOAD_TOO_LARGE, unsupported media types to 415 UNSUPPORTED_MEDIA_TYPE and unexpected failures to 500 INTERNAL_ERROR. Document applicable responses in OpenAPI.
- Log unexpected failures once with a request ID and sanitized context. Return a safe Hebrew message without internal details.
- In frontend/src/utils/httpClient.ts use one axios instance whose interceptors parse error bodies defensively and classify HTTP, network, timeout and invalid-response failures. Ignore superseded requests. Show a Hebrew fallback for unrecognized responses. Never display raw HTML or exception text.
- Keep error state local to the affected list, form or row. Attach server field errors to the matching inputs even if client checks passed. Show unmapped errors in the relevant section. Ignore stale field errors for values edited since submission. Always release pending controls when the active request settles. Never automatically replay writes after ambiguous network failures.

### Interaction rules

1. Start on page 1 with empty search and all statuses. Keep editable search inputs separate from the applied query. Submit ״חיפוש בכותרת״ and the selected status together using ״חפש״ or Enter. Reset to page 1. Omit status for ״כל הסטטוסים״. Typing and changing the filter alone never trigger a request.
2. Show ״הקודם״, ״עמוד 1 מתוך 3״ with live values, and ״הבא״. Disable unavailable actions. Compute pages from the filtered total, minimum one for display. Paging and retry use the applied query even when draft inputs have changed.
3. Show ״טוען פניות…״ during loading, ״לא נמצאו פניות״ on empty success, and a Hebrew error with ״נסה שוב״ on failure. Retry the same failed request. Ignore superseded responses, including errors.
4. Creation uses ״כותרת״, ״תיאור״ and ״צור פנייה״. Guard duplicate submits and disable the button while pending. The server sets open. On success clear form, draft and applied filters, return to page 1 and fetch fresh data showing the new ticket first. On failure preserve input, show an error and allow resubmission. Never insert an unsaved ticket.
5. Map open → פתוחה, in_progress → בטיפול, closed → סגורה. Allow every transition. Immediately PATCH on selection without a save button. Show the chosen value and disable only that row’s selector while pending. On failure restore its previous value and show an inline error. On success refresh the current applied view. If the row leaves the filter and the page empties, fetch the preceding page when available.
6. Distinguish write success followed by a failed refresh from a failed write. Retry only the read after a committed write. Concurrent updates on different rows must preserve each other's pending states. Never let a late mutation response restore an obsolete search.

## Reviewer setup

- From a clean clone, `docker compose up --build` must serve the UI at http://localhost:8080 with Docker Compose alone. No local Node, MySQL, manual SQL or mandatory .env editing. Provide documented local-only defaults and an optional .env.example. Support Windows Docker Desktop. Avoid host-specific scripts or CPU architecture overrides.
- Use separate frontend and backend Dockerfiles. Serve the built client with Nginx and proxy /api to the backend service preserving the prefix. Bind only the web port to loopback. Use internal Compose service names between containers. Keep MySQL private with a named volume.
- Wait for MySQL health, initialize the DataSource, run pending TypeORM migrations via runMigrations(), seed once and start the API. Surface startup failures clearly. Use a transaction and persistent seed marker so a restart never duplicates or resets data. Never wipe existing data automatically.
- Fresh DB must have exactly 25 realistic Hebrew tickets across all statuses and multiple past dates. Include blank descriptions, a timestamp tie, open ״חשבונית חסרה״ and closed ״חשבונית כפולה״. Verify 10/10/5 pagination. Verify a new record and a changed status survive a full down/up without volume deletion.

## Security review

Use [OWASP Top 10 2025](https://owasp.org/Top10/2025/) as a checklist. Document evidence and limitations. Do not claim certification.

| Risk | Implementation or scope |
| --- | --- |
| A01 Access control | Expose only intended operations. Whitelist writable fields. Everyone with access can read and update tickets. Keep this demo local. |
| A02 Misconfiguration | Same-origin proxy, security headers on actual responses, no debug output, private DB and limited DB privileges. |
| A03 Supply chain | Commit lockfiles, use npm ci, pin supported images and review dependency audit findings. |
| A04 Cryptography | Keep secrets out of source, browser bundles and logs. HTTP is for loopback only. Require TLS before remote use. |
| A05 Injection | Bind all SQL values, fix ordering server-side, render plain React text, never inject HTML. |
| A06 Insecure design | Limit payload size, enforce page size and validations server-side, guard duplicate submissions. |
| A07 Authentication | Assignment excludes identity. Record the lack of user isolation and avoid public deployment. |
| A08 Integrity | Review migration and seed scripts, verify dependency integrity, reject client-provided server fields. |
| A09 Logging and alerting | Log request ID, route, status and sanitized errors. Exclude bodies, query text and credentials. External alerting is outside this demo. |
| A10 Exceptional conditions | Centralize error handling, use bounded waits, roll back failed transactions and never expose SQL or stack traces. |

## Verification and handoff

Write tests alongside each feature. Provide reproducible commands for lint, typecheck, build and all test suites. Use a dedicated disposable MySQL test database with a guard against running cleanup on the demo database.

| Level | Required evidence |
| --- | --- |
| Unit | Trimmed title lengths 2/3/100/101, blank title, missing description, 2000/2001 characters, status mapping and pagination boundaries. |
| API integration | Supertest with the Express app (no bound port) against real MySQL with the same TypeORM migrations as the demo. Verify entity mapping and transaction rollback. Verify seed twice, stable tie ordering, Hebrew title-only matching, literal special characters, combined filters and totals, generated fields, every status transition, invalid payloads, unknown IDs and safe error bodies. |
| React | Vitest, Testing Library, user-event and MSW. Test Enter and click, draft vs applied values, reverse response order, retry, empty state with usable form, duplicate submit prevention, failure preserving input, success reset, row rollback and page fallback. |
| Browser | Playwright against isolated Compose services. Create from a filtered later page and verify reset. Search חשבונית with פתוחה and see only חשבונית חסרה on fresh seed. Close it and verify removal. Use a separate fixture with 11 open rows to verify page 2 falls back to page 1. |

Add regression tests for both validation boundaries. Run identical input cases through browser validators and direct API requests, including padded titles, emoji, blank fields and boundary lengths. Assert invalid UI submissions produce zero requests and invalid API writes leave MySQL unchanged. Test malformed JSON, numeric text for integers, extra fields, a forced repository exception with sanitized 500 output, server-only field errors, non-JSON proxy failures, timeouts and successful recovery without duplicate writes.

Run [Fallow](https://www.fallow.tools/docs/analysis/duplication/) as an optional local development review for dead code and duplication after tests. Pin the tool if installed. Review findings manually, especially framework entry points and generated clients. Never auto-delete code or block reviewer startup on this tool.

Finish with a concise README covering startup, URL, design choices, API examples, test commands, persistence, safe shutdown, explicit destructive reset warning and known limits. Check desktop and narrow layouts. Report commands actually run, failures, skipped checks and reasons. Never mark unexecuted tests as passing.
