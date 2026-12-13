# AI Usage

This document records how generative AI tools are used in `hexablock-suite-backend`, as required by
Section 7 of the semester project brief. The team remains fully responsible for every line of code,
architecture decision, test, and documentation in this repository. No real secrets or credentials
were shared in AI prompts.

## Tools

| Tool / Harness | Model / version | Role in the workflow |
| --- | --- | --- |
| Claude Code | Claude Opus 5.5 | Initial API contract design (`docs/openapi.yaml`) and repository setup |
| Google Gemini (Web / Chat) | Gemini 3.1 Pro | Architectural mentoring, backend UML class diagram design, agent guidelines (`AGENTS.md`, `docs/ORCHESTRATOR.md`), Codex role profiles, and CI/CD deployment diagnosis |
| GitHub Copilot SDK in VS Code | `gpt-6-luna` (and session-unspecified models in Entries #08, #10, #12) | Backend scaffolding, PostgreSQL persistence, JWT/AOP security foundation, Auth/Levels/Progress/Leaderboard endpoints, and three-layer unit/integration testing |
| GitHub Copilot coding agent | Model not exposed in task metadata | Post-merge branch reintegration and CI/Commitlint regression repair (Entry #07) |
| Google Antigravity | Gemini | Structured AOP logging, idempotent level seeder CLI, configurable CORS middleware, written documentation standardization, and terminal/Docker verification under `.codex/agents/` workflows |

## Usage log

### Entry #01 — Define the API contract and create the repository

- **Date / Commit(s) / PR:** `2026-11-30` · `cfddf72` (`docs(api): add the API contract and repository documentation`) on `main`.
- **Tool & model:** Claude Code (`Claude Opus 5.5`).
- **Task:** Define the shared REST API contract (`docs/openapi.yaml`) for authentication, progress, leaderboards, and levels, and initialize the backend repository.
- **Prompt (faithful paraphrase):** Can the backend start before the client's application layer exists? Work on the shared contracts: progress, level format, and the API. Then create the backend repository, invite collaborators, and leave infrastructure for later.
- **Result:** Delivered `docs/openapi.yaml` (OpenAPI 3.1) covering authentication, progress, leaderboard, and level endpoints, along with the initial `README.md`, `LICENSE`, `.github/pull_request_template.md`, and `.gitignore`.
- **Team decisions & modifications:**
  - Confirmed that the backend depends only on exchanged data contracts, not client use cases.
  - Kept one progress record per player and `gameId` with best-result merge semantics (`max` score, `max` stars, `min` moves).
  - Ranked Hexa Sort leaderboards by fewest moves and adopted the initial Hexa Fit 10–100 score/star formula.
  - Defined per-level color palettes and optional `initialStacks` for Hexa Sort.
  - Made level reads public and required JWT authentication for progress and leaderboards.
- **Verification & lessons / limitations:** Parsed YAML with `js-yaml`, resolved all 66 internal `$ref` targets, verified unique `operationId` values and path parameters, and validated 21 valid/invalid examples with `ajv`. Limitations: `date-time` formats and an official OpenAPI linter were not run at this stage.

### Entry #02 — Configure backend agent guidelines, orchestrator, and role profiles

- **Date / Commit(s) / PR:** `2026-11-30` · `3992ba0`, `a521707`, `0ecc803` · PR #1 (`chore/backend-init-setup`, merged via `a611935`).
- **Tool & model:** Google Gemini (`Gemini 3.1 Pro`).
- **Task:** Create `AGENTS.md`, `docs/ORCHESTRATOR.md`, and `.codex/agents/*.toml` role profiles adapted to the Node.js + TypeScript backend and three-layer test architecture.
- **Prompt (faithful paraphrase):** Create `AGENTS.md` and an orchestrator guide oriented to the backend based on the project brief and client workflow, reference the brief and AI template locally, adapt `.codex/agents/{designer,implementer,ai_usage_reviewer}.toml`, add three-layer test architecture rules, and update `AI_USAGE.md`.
- **Result:** Delivered `AGENTS.md`, `docs/ORCHESTRATOR.md`, `.codex/agents/designer.toml`, `.codex/agents/implementer.toml`, `.codex/agents/ai_usage_reviewer.toml`, and versioned reference documents under `docs/references/`.
- **Team decisions & modifications:**
  - Normalized the orchestrator path to `docs/ORCHESTRATOR.md` and kept all links strictly internal to `hexablock-suite-backend`.
  - Standardized the three-layer test architecture (AAA specs, Testing API Builders in `tests/support/builders/`, Object Mothers in `tests/support/mothers/`).
  - **Evidenced AI error corrected:** An earlier scaffolding draft collapsed Clean Architecture Layers 3 and 4 into a single folder (`src/adapters` or `src/infrastructure`). Caught by the team against Section 3.4 of the brief and corrected to four explicit layers (`domain`, `application`, `adapters`, `infrastructure` + `src/main.ts`).
- **Verification & lessons / limitations:** Reviewed structurally against `docs/openapi.yaml`, `README.md`, and Section 7 of the brief. Limitation: Gemini had no direct local write access, so local file verification ran in the next step.

### Entry #03 — Scaffold the backend runtime, health check, and quality gates

- **Date / Commit(s) / PR:** `2026-12-01` · `17d2dc9`, `627570f`, `d6cf0fb`, `97abd89`, `35c73e7`, `0af504c` · PR #1 (`chore/backend-init-setup`, merged via `a611935`).
- **Tool & model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Scaffold the Node.js 22.12+ / TypeScript backend with four Clean Architecture layers, Zod environment validation, health-check vertical slice, `ICommandService` logging decorator, Swagger UI, three-layer tests, Husky/Commitlint, and GitHub Actions CI.
- **Prompt (faithful paraphrase):** Report branch, stack, file tree, framework recommendation, and checks before editing. After approval, scaffold the four layers, health check, `ICommandService` AOP decorator, Swagger UI at `/api/docs`, error middleware, architecture guard, and CI without altering `docs/openapi.yaml` or adding business endpoints, DB migrations, or vendor deployment files.
- **Result:** Added `package.json`, TypeScript/ESLint/Commitlint/Husky configs, `.env.example`, `.github/workflows/ci.yml`, `scripts/check-clean-architecture.mjs`, four-layer health scaffold, Swagger UI, error middleware, and unit/HTTP integration tests; renamed `AGETS.md` to `AGENTS.md`.
- **Team decisions & modifications:**
  - Adopted Mark Seemann's Decorator convention on `ICommandService<TCommand, TResult = void>`, composed only in `src/main.ts`.
  - Kept `docs/openapi.yaml` unchanged and avoided vendor-specific deployment files.
  - **Evidenced AI errors corrected:** (1) Initial test specs imported `HealthStatusMother` directly; corrected so specs call only Builders and Builders call Mothers. (2) TypeScript `TS2345` in the generic logging test builder fixed with an explicitly typed promise. (3) Six initial ESLint errors (Node globals and unused `_command`) fixed. (4) Initial dependency audit reported 8 vulnerabilities; upgraded Vitest to `5.1.2` and Zod to `4.6.7` to reach 0 vulnerabilities.
- **Verification & lessons / limitations:** Passed `npm ci` (0 vulnerabilities), `typecheck`, `lint`, `check-clean-architecture.mjs` (including negative import probe), `build`, `test:coverage` (3 files, 5 tests, 65.38% statements), and Commitlint hook checks. Limitation: ran on Node.js 24.16.0 locally with a static health driver prior to PostgreSQL integration.

### Entry #04 — Design the backend Clean Architecture class diagram

- **Date / Commit(s) / PR:** `2026-12-01` – `2026-12-02` · `73bbf6a` (`docs(docs): add backend class diagram`) · PR #2 (`docs/backend-class-diagram`, merged via `9b39585`).
- **Tool & model:** Google Gemini (`Gemini 3.1 Pro`).
- **Task:** Design the complete editable backend UML class diagram (`docs/backend_class_diagram.drawio`) aligned with `docs/openapi.yaml` and the four-layer Clean Architecture.
- **Prompt (faithful paraphrase):** Generate a draw.io-importable UML class diagram covering all four Clean Architecture layers, 10 use cases, AOP decorators over `ICommandService`, Layer 3 repository adapters behind a SQL client interface (Option B), and Layer 4 drivers, aligned with `docs/openapi.yaml` and existing `src/` files.
- **Result:** Delivered the complete two-part draw.io XML assembled into `docs/backend_class_diagram.drawio`.
- **Team decisions & modifications:**
  - Placed `AuthorizationCommandServiceDecorator` in Layer 2 alongside `LoggingCommandServiceDecorator`, with `JwtAuthMiddleware` in Layer 4.
  - Placed SQL repository adapters in Layer 3 behind `ISQLDatabaseClient` (Option B: Adapter + DIP).
  - Moved transport-only `schemaVersion: 1` out of Domain (`StoredLevel`) into Layer 3 DTOs.
  - **Evidenced AI errors corrected:** (1) Initial draft invented email-based auth, extra `HealthStatus` fields, and missing use cases because source files were not yet supplied; realigned 1-to-1 with `docs/openapi.yaml` and `src/`. (2) Second XML draft truncated mid-edge and caused vertical rendering artifacts in draw.io; flattened to `parent="1"` and `page="0"`. (3) Fourth draft had oversized boxes, unwanted DDD stereotypes, and multi-member lines; fixed with `overflow=fill;` and one member per line. (4) Placed `schemaVersion` in Domain and used SQL-ambiguous naming; corrected after team review.
- **Verification & lessons / limitations:** Structurally verified against `docs/openapi.yaml` and `src/`, assembled into `docs/backend_class_diagram.drawio`, and merged via PR #2. Lesson: supply exact contracts and source files upfront to eliminate diagram drift.

### Entry #05 — Implement provider-neutral PostgreSQL persistence

- **Date / Commit(s) / PR:** `2026-12-02` · `4c95959`, `35dc035`, `05c5918`, `44d4078`, `1c65037` · PR #3 (`feat/core-postgres-db`, merged via `fd2ff5e`).
- **Tool & model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Implement the PostgreSQL persistence foundation (`ISQLDatabaseClient`, `PostgresDatabaseClient`, `MigrationRunner`, idempotent `001_initial_schema.sql`), live DB health check, graceful shutdown, Docker Compose PostgreSQL 16 service, and PostgreSQL CI integration tests.
- **Prompt (faithful paraphrase):** Report branch, existing infrastructure, file plan, and Docker-free unit test design before editing. After approval, implement the SQL gateway, `pg` adapter, idempotent migrations, DB-backed health driver, graceful shutdown, Docker Compose service, CI service, and tests without altering `docs/openapi.yaml` or adding business repositories.
- **Result:** Added `ISQLDatabaseClient`, `PostgresDatabaseClient`, `MigrationRunner`, `migrate.ts`, `migrations/001_initial_schema.sql`, DB-backed `HealthCheckDriver`, `docker-compose.yml`, CI PostgreSQL service, and unit/integration tests.
- **Team decisions & modifications:**
  - Kept `game_id` polymorphic (`TEXT`) and `board`/`config` as `JSONB` with idempotent DDL and partial leaderboard indexes.
  - Added `users.role` (`player` / `admin`, default `player`), tracked migrations in `schema_migrations`, bound HTTP to `0.0.0.0`, and enabled TLS for `sslmode=require` / `production`.
  - Separated instant in-memory unit tests (`FakeSQLDatabaseClient`) from real PostgreSQL 16 integration tests.
  - **Evidenced AI error corrected:** Initial unit Builders exposed their fake database client publicly and a spec configured it directly; encapsulated as `private readonly` behind Builder `given...` methods.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `check-clean-architecture.mjs`, `build`, `npm test` (4 files, 8 tests), `test:coverage` (49.2% statements), `db:migrate` / `db:migrate:dev` on a clean Docker PostgreSQL 16 volume, and `test:integration` (2 files, 6 tests). Limitation: verified against local Docker PostgreSQL 16 rather than a cloud database.

### Entry #06 — Implement domain errors, JWT authentication, and authorization AOP foundation

- **Date / Commit(s) / PR:** `2026-12-02` · `5f7a67f`, `b1c9d58`, `1fadc5c`, `d3c0cc1`, `969fe87`, `c55a1df` · PR #4 (`feat/core-errors-aop-jwt`, merged via `55d4c7d`).
- **Tool & model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Implement the 7 domain errors, shared types (`GameId`, `LevelGameId`, `UserRole`), `AuthorizationCommandServiceDecorator`, `ILevelExistencePort`, `JwtTokenService`, `JwtAuthMiddleware`, centralized `ErrorHandlerMiddleware`, architecture guard for `jsonwebtoken`, and tests.
- **Prompt (faithful paraphrase):** Report branch, error schemas, file plan, and JWT middleware behavior before editing. After approval, implement the domain error hierarchy, authorization AOP decorator, JWT service/middleware, logger-backed error handler, guard update, and unit/HTTP tests without modifying `docs/openapi.yaml` or persistence.
- **Result:** Added domain errors and shared types, authorization decorator and ports, JWT service and Express middleware, `ErrorResponseDto`, centralized HTTP error mapping, architecture guard rule, and unit/integration tests.
- **Team decisions & modifications:**
  - Restored prototype chain in `DomainError` (`Object.setPrototypeOf`) for reliable `instanceof` checks.
  - Segregated `ILevelExistencePort` (ISP) and kept JWT verification strictly in Layer 4 (`jsonwebtoken` forbidden in Layers 1–3).
  - Mounted `JwtAuthMiddleware` per protected route rather than globally so public endpoints remain accessible.
  - **Evidenced AI error corrected:** Initial Express request typing used a global `namespace` rejected by `@typescript-eslint/no-namespace`; replaced with module augmentation on `express-serve-static-core`.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `check-clean-architecture.mjs`, `build`, `npm test` / `test:coverage` (7 files, 24 tests, 82.5% statements), and Commitlint validation on all commits.

### Entry #07 — Reintegrate `main` and fix CI validation regressions

- **Date / Commit(s) / PR:** `2026-12-03` · `f5bc1c0`, `1f3e596`, `569612a`, `0582e40`, `0c53ea2`, `016da0e`, `4a8ff29` · PR #4 (`feat/core-errors-aop-jwt`, merged via `55d4c7d`).
- **Tool & model:** GitHub Copilot coding agent (model not exposed in task metadata).
- **Task:** Reintegrate `main` into `feat/core-errors-aop-jwt` and resolve post-merge CI regressions in the architecture guard, dependencies, lockfile metadata, and Commitlint scope allowlist.
- **Prompt (faithful paraphrase):** Merge the updated base branch, investigate failures in the resulting CI run, fix the root causes, and resolve the rejected `docs(ai)` commit scope in `commit-lint`.
- **Result:** Restored missing JWT guard declarations in `scripts/check-clean-architecture.mjs`, restored `jsonwebtoken` dependency and lockfile `libc` metadata, and added `ai` to `.commitlintrc.cjs`.
- **Team decisions & modifications:**
  - Preserved all Layer 1–3 JWT import guards and added `ai` to the explicit scope enum so `docs(ai)` commits validate cleanly without rewriting git history.
  - **Evidenced AI errors corrected:** Post-merge conflict resolution accidentally dropped `jwtProtectedLayers` and `forbiddenJwtImports` declarations (causing `ReferenceError` and ESLint `no-undef` in CI run `47025204510`), and a `docs(ai)` commit failed `commit-lint` because `ai` was absent from `.commitlintrc.cjs`. Both were detected by GitHub Actions CI and fixed in follow-up commits.
- **Verification & lessons / limitations:** Verified via CI run `47033662534` (architecture guard + automated tests passing) and local `npx commitlint`, `npm ci`, and `git diff --check`. Lesson: always run both ESLint and the standalone architecture guard after resolving merge conflicts.

### Entry #08 — Implement authentication endpoints and refactor integration tests

- **Date / Commit(s) / PR:** `2026-12-03` · `43d9229`, `1e0a26d`, `46b2dd8`, `6cf6b33`, `7d93a4f`, `ddb32c9` · PR #5 (`feat/auth-endpoints`, merged via `44df2cc`).
- **Tool & model:** GitHub Copilot SDK in VS Code (model identifier not exposed in session metadata).
- **Task:** Implement `POST /auth/register` and `POST /auth/login` across all four Clean Architecture layers and refactor PostgreSQL/HTTP integration tests into the three-layer Spec/Builder/Object Mother architecture.
- **Prompt (faithful paraphrase):** Report branch, Auth contract, planned files, and cleanup strategy before editing. After approval, implement registration/login, BCrypt hashing, JWT issuance, `SQLUserRepositoryAdapter` (with PostgreSQL `23505` mapping), and tests; then encapsulate all HTTP/SQL integration setup and assertions behind Builders.
- **Result:** Added `Username`, `User`, `RegisterUserUseCase`, `LoginUseCase`, `SQLUserRepositoryAdapter`, `BcryptPasswordHasher`, `AuthController`/`AuthMapper`/DTOs, `auth.routes.ts`, BCrypt architecture guard, and Builder-encapsulated PostgreSQL integration tests.
- **Team decisions & modifications:**
  - Used `bcryptjs` with configurable `BCRYPT_SALT_ROUNDS`, `crypto.randomUUID()`, and strict `USERNAME_TAKEN` / `INVALID_CREDENTIALS` error messages matching `docs/openapi.yaml`.
  - Scoped integration cleanup in `afterEach` strictly to test-created usernames and verified cleanup with assertions.
  - **Evidenced AI errors corrected:** (1) Initial pre-edit plan omitted `SQLUserRepositoryAdapter`; added after user review. (2) First BCrypt guard scan sat inside the relative-import loop; moved to a dedicated pass. (3) TypeScript error passing `unknown` to Supertest `send()` fixed by narrowing to `object`. (4) `SQLUserRepositoryAdapter.save()` silently returned the input entity if `INSERT ... RETURNING` returned no row; changed to throw an explicit error with unit test coverage.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `check-clean-architecture.mjs`, `build`, `npm test` (9 files, 33 tests, 52.81% statements), `test:integration` (5 files, 26 tests against PostgreSQL 16), and Commitlint.

### Entry #09 — Diagnose missing Render auto-deploy and configure CI Deploy Hook

- **Date / Commit(s) / PR:** `2026-12-04` · `e42f076` (`ci(ci): trigger render deploy hook after ci checks pass`) · PR #6 (`ci/render-deploy-hook`, merged via `c99edfe`).
- **Tool & model:** Google Gemini (`Gemini 3.1 Pro`).
- **Task:** Diagnose why merges to `main` did not trigger automatic Render deployments and design a CI-gated Render Deploy Hook job in `.github/workflows/ci.yml`.
- **Prompt (faithful paraphrase):** My PR was merged into `main`, but Render did not deploy. Evaluate native GitHub App/webhook permissions vs. triggering a Render Deploy Hook from GitHub Actions, and draft the guarded `deploy-render` job and commit naming.
- **Result:** Identified from Render logs that prior deploys were manual configuration deploys, explained why a raw GitHub webhook would trigger on feature branches, and delivered the `deploy-render` job guarded by `needs: [clean-architecture-guard, automated-tests]` and `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`.
- **Team decisions & modifications:**
  - Chose Option B (`RENDER_DEPLOY_HOOK_URL` GitHub Actions secret) to avoid altering third-party GitHub App permissions on the repository owner's account while ensuring deploys run only after CI passes on `main`.
  - Adjusted the final commit scope to `ci(ci): trigger render deploy hook after ci checks pass` (`e42f076`) to match `.commitlintrc.cjs`.
- **Verification & lessons / limitations:** Verified `needs:` job IDs (`clean-architecture-guard`, `automated-tests`) in `.github/workflows/ci.yml`, configured `RENDER_DEPLOY_HOOK_URL` in GitHub Secrets without committing credentials, and validated via PR #6 merge to `main`.

### Entry #10 — Implement Fit and Sort level endpoints

- **Date / Commit(s) / PR:** `2026-12-04` · `7989287`, `d3ab168`, `506eef2`, `ad91add` · PR #7 (`feat/levels-endpoints`, merged via `add7c6a`).
- **Tool & model:** GitHub Copilot SDK in VS Code (model identifier not exposed in session metadata).
- **Task:** Implement `GET /levels/{levelGameId}`, `GET /levels/{levelGameId}/{levelId}`, and admin-only `PUT /levels/{levelGameId}/{levelId}` with hexagonal board shapes, Fit/Sort validator strategies, JSONB SQL upsert, and three-layer tests.
- **Prompt (faithful paraphrase):** Report branch, contract, file plan, and test isolation before editing. After approval, implement Levels across four layers with center-relative axial geometry, the 6 lowercase Flutter color tokens, strict `updatedSince` filtering, `PutLevel` admin authorization, and selective integration cleanup.
- **Result:** Added `AxialCoord`, `Color`, `IBoardShapeSpec`, `RadiusBoardShape`, `CustomBoardShape`, `StoredLevel<TConfig>`, `ILevelValidator<TConfig>`, `FitLevelValidator`, `SortLevelValidator`, `ListLevelsUseCase`, `GetLevelUseCase`, `PutLevelUseCase`, `SQLLevelRepositoryAdapter`, `LevelController`/`LevelMapper`/DTOs, `levels.routes.ts`, and unit/PostgreSQL integration tests.
- **Team decisions & modifications:**
  - Kept transport `schemaVersion: 1` in Layer 3 DTOs/Mapper rather than Domain, wrapped `PutLevelUseCase` with `AuthorizationCommandServiceDecorator(['admin'])`, and used strict `updated_at > $2` filtering.
  - **Evidenced AI errors corrected:** (1) Initial board-shape unit test expected 9 cells for axial radius 1 instead of 7; caught by unit test and corrected. (2) Repository test Builder destructured `getKey()` from `StoredLevel`, losing `this`; caught by unit tests and fixed. (3) Invalid path `levelId` validation message mismatch caught by integration tests and standardized.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `check-clean-architecture.mjs`, `build`, `npm test` (14 files, 80 tests, 47.70% statements), `test:integration` (6 files, 42 tests against PostgreSQL 16), and Commitlint.

### Entry #11 — Implement player progress endpoints

- **Date / Commit(s) / PR:** `2026-12-05` · `e235a9d`, `bbb7230`, `eacf4ea`, `aef19cd` · PR #8 (`feat/progress-endpoints`, merged via `a7af1e8`).
- **Tool & model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Implement `GET /progress`, `GET /progress/{gameId}`, and `POST /progress/{gameId}/entries` across four Clean Architecture layers with improvement-only merge semantics and isolated PostgreSQL integration tests.
- **Prompt (faithful paraphrase):** Report branch, endpoint contract, schema columns, and file plan before editing. After approval, implement the progress vertical slice matching `docs/openapi.yaml` with `ProgressRecord<TEntry>`, entry-type validation (422) before level existence (404), atomic failure behavior, JWT principal identity, and dedicated `ProgressIntegrationBuilder`.
- **Result:** Added `ProgressRecord<TEntry>`, `ScoreRecord`, `FitRecord`, `SortRecord`, `GetAllProgressUseCase`, `GetGameProgressUseCase`, `SyncProgressUseCase`, `SQLProgressRepositoryAdapter`, `ProgressController`/`ProgressMapper`/DTOs, `progress.routes.ts`, and unit/integration tests.
- **Team decisions & modifications:**
  - Validated all entry types first (`422`) and all level IDs second via `ILevelExistencePort` (`404`) before merging/saving.
  - Preserved `achievedAt` on equal or worse submissions via strict SQL `CASE WHEN` upserts and ordered levels by `level_id ASC`.
  - Wrapped all three progress use cases with `AuthorizationCommandServiceDecorator(['player', 'admin'])` and `LoggingCommandServiceDecorator`.
  - **Evidenced AI errors corrected:** First implementation draft used a type union alias instead of the required abstract generic `ProgressRecord<TEntry>`, pushed merge logic into SQL instead of `SyncProgressUseCase`, and omitted authorization decorators from the two GET use cases. Caught during coordinator review and corrected before merging.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `check-clean-architecture.mjs`, `build`, `npm test` (18 files, 104 tests, 49.22% statements / 49.13% lines), `test:integration` (7 files, 57 tests), and Commitlint.

### Entry #12 — Prevent shared PostgreSQL integration test races

- **Date / Commit(s) / PR:** `2026-12-05` · `d7f03f4`, `1187bfb` · PR #8 (`feat/progress-endpoints`, merged via `a7af1e8`).
- **Tool & model:** GitHub Copilot SDK in VS Code (model identifier not exposed in session metadata).
- **Task:** Diagnose and fix the CI `automated-tests` failure where `levels.test.ts` received HTTP 500 when running concurrently with `progress.test.ts` against the same PostgreSQL database.
- **Prompt (faithful paraphrase):** Investigate the failed automated integration test on PR #8, identify its root cause, fix it, verify locally, and record the fix.
- **Result:** Updated `package.json` so `test:integration` runs Vitest with `--no-file-parallelism`, preventing cross-file races on shared mutable PostgreSQL tables.
- **Team decisions & modifications:**
  - Kept the fix in the integration test runner rather than weakening production behavior or adding timing hacks.
  - **Evidenced AI error corrected:** Initial local integration run omitted `DATABASE_URL` and failed in setup; rerun with the local PostgreSQL 16 URL.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `build`, `check:architecture`, and two consecutive `npm run test:integration` runs (7 files, 57 tests each).

### Entry #13 — Implement the paginated leaderboard endpoint

- **Date / Commit(s) / PR:** `2026-12-06` · `61ac7ce`, `0fcf8b4`, `f2a73b2`, `cd5005b` · PR #9 (`feat/leaderboard-endpoint`, merged via `413f77d`).
- **Tool & model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Implement `GET /leaderboard/{gameId}` with variant-specific `IRankingPolicy` strategies, `ILevelExistencePort` validation, SQL `limit`/`offset` pagination, deterministic tie-breaking, and three-layer tests.
- **Prompt (faithful paraphrase):** Report branch, contract, diagram classes, and planned files before editing. After approval, implement the leaderboard vertical slice using Strategy/OCP ranking policies, `['player', 'admin']` authorization, no caching AOP, and isolated unit/PostgreSQL tests.
- **Result:** Added `IRankingPolicy`, `HighScoreRankingPolicy`, `StarsRankingPolicy`, `FewestMovesRankingPolicy`, `LeaderboardItem`, `LeaderboardPage`, `GetLeaderboardUseCase`, `SQLLeaderboardRepositoryAdapter`, `LeaderboardController`/`LeaderboardMapper`/DTOs, `leaderboard.routes.ts`, and unit/integration tests.
- **Team decisions & modifications:**
  - Aligned deterministic username tie-breaking between PostgreSQL (`COLLATE "C"`) and domain comparators; computed ranks as `offset + index + 1`.
  - Deliberately omitted a caching AOP decorator to avoid invalidation complexity and architectural drift.
  - **Evidenced AI errors corrected:** (1) Initial `LeaderboardMapper` copied any defined metric field rather than selecting strictly by `gameId`. (2) Initial integration test produced an empty page via `offset` rather than testing a genuinely empty level (`total: 0`). Both caught in review and corrected.
- **Verification & lessons / limitations:** Passed `typecheck`, `lint`, `check-clean-architecture.mjs`, `build`, `npm test` (21 files, 120 tests, 49.19% statements), `test:integration` (8 files, 65 tests), and Commitlint.

### Entry #14 — Enhance AOP structured logging and payload sanitization

- **Date / Commit(s) / PR:** `2026-12-09` · `57e0d29`, `8d3d3ab` · PR #10 (`feat/aop-structured-logging`, merged via `0545418`).
- **Tool & model:** Google Antigravity (`Gemini`).
- **Task:** Upgrade `ILoggerPort`, `LoggingCommandServiceDecorator`, `ConsoleLogger`, and `src/main.ts` to emit structured, correlated, sanitized, latency-aware JSON logs while keeping Layer 2 100% pure.
- **Prompt (faithful paraphrase):** Report current logging gaps, files to modify, and sample outputs before editing. After approval, add `warn` to `ILoggerPort`, enrich `LoggingCommandServiceDecorator` with `commandName`, pure `executionId`, injectable clock, `slowThresholdMs`, recursive `[REDACTED]` sanitization, string truncation, array summarization, and `DomainError` vs. unexpected error differentiation, and add deterministic AAA unit tests.
- **Result:** Updated `ILoggerPort`, `LoggingCommandServiceDecorator`, `ConsoleLogger`, `src/main.ts`, `LoggingCommandServiceBuilder`, `LoggingCommandServiceDecorator.spec.ts`, and 5 existing test Builders.
- **Team decisions & modifications:**
  - Kept `LoggingCommandServiceDecorator` generic and free of `node:crypto` or external imports, injecting optional `now` and `generateExecutionId` providers for deterministic tests.
  - Unified `src/main.ts` on one `ConsoleLogger` instance with consistent `commandName` labels across all 10 use cases.
- **Verification & lessons / limitations:** Passed `typecheck`, `npx eslint src tests scripts`, `check-clean-architecture.mjs`, `build`, `npm test` (21 files, 124 tests), `git diff --check`, and GitHub Actions CI on PR #10.

### Entry #15 — Implement idempotent level seeder CLI and tests

- **Date / Commit(s) / PR:** `2026-12-09` · `b2ad938`, `5648b8b`, `f782fbb`, `50a0c8f` · PR #11 (`chore/deploy-render-neon-seed`, merged via `35c0083`).
- **Tool & model:** Google Antigravity (`Gemini`).
- **Task:** Implement an idempotent Layer 4 level seeder (`npm run db:seed`, `npm run db:seed:dev`) reusing `LevelMapper` and `PutLevelUseCase` (with admin AOP authorization), align `seeds/levels/sort/{9,10}.json` to `radius: 2`, and add unit/PostgreSQL integration tests.
- **Prompt (faithful paraphrase):** Report branch, seed JSON compatibility, file plan, and test isolation before editing. After approval, implement `LevelSeeder`, `FsLevelFileSource` (ignoring `index.json`), and `seed.ts`, fix `sort/9.json` and `sort/10.json` to `radius: 2`, add three-layer unit/integration tests, and verify idempotency with two consecutive `db:seed:dev` runs.
- **Result:** Added `LevelSeeder.ts`, `FsLevelFileSource.ts`, `seed.ts`, `db:seed` / `db:seed:dev` scripts, 25 validated seed level JSONs (`15 fit` + `10 sort`), and unit/integration tests.
- **Team decisions & modifications:**
  - Separated `FsLevelFileSource` from the Humble Object CLI entrypoint `seed.ts` for clean filesystem integration testing.
  - Relocated five out-of-radius `initialStacks` in `seeds/levels/sort/10.json` to valid free cells within `radius: 2` while keeping `docs/openapi.yaml` and `SortLevelValidator` untouched.
  - **Evidenced AI error corrected:** Initial `LevelSeederBuilder.ts` typed `InMemoryLevelRepository`'s internal map as `Map<string, StoredLevel>` instead of `Map<string, StoredLevel<unknown>>`, causing `TS2345` on generic `save<TConfig>`. Caught by `npm run typecheck` and fixed immediately.
- **Verification & lessons / limitations:** Passed `typecheck`, ESLint, `check-clean-architecture.mjs`, `build`, `npm test` (22 files, 129 tests, 50.72% statements), `test:integration` (9 files, 67 tests), two consecutive `db:seed:dev` runs (`created=25, updated=0` then `created=0, updated=25`), and CI on PR #11.

### Entry #16 — Implement configurable CORS middleware in Layer 4

- **Date / Commit(s) / PR:** `2026-12-09` · `6c05c2f`, `03ae6cd`, `05dfd37` · PR #11 (`chore/deploy-render-neon-seed`, merged via `35c0083`).
- **Tool & model:** Google Antigravity (`Gemini`).
- **Task:** Add environment-configurable CORS support (`CORS_ORIGIN` in `EnvConfig` and `.env.example`, zero-dependency middleware in Layer 4) with Supertest HTTP integration tests.
- **Prompt (faithful paraphrase):** Implement `CORS_ORIGIN` (default `'*'` or comma-separated allowlist), register CORS middleware first in `createApp`, add 4 AAA Supertest integration tests in `tests/integration/cors.test.ts`, and verify all quality gates.
- **Result:** Added `src/infrastructure/config/corsOrigin.ts`, `src/infrastructure/http/middleware/cors.ts`, `CorsIntegrationBuilder.ts`, and `tests/integration/cors.test.ts`; updated `env.ts`, `.env.example`, `app.ts`, and `main.ts`.
- **Team decisions & modifications:**
  - Extracted pure `parseCorsOrigin` into `corsOrigin.ts` so importing `createApp` in tests does not trigger eager `process.env` parsing in `env.ts`.
  - Emitted `Vary: Origin` on allowlist matches and `204` on preflight `OPTIONS` requests.
- **Verification & lessons / limitations:** Passed `typecheck`, ESLint, `check-clean-architecture.mjs`, `build`, `npm test` (22 files, 129 tests), `test:integration` (10 files, 71 tests), Commitlint, and CI on PR #11.

### Entry #17 — Standardize written backend documentation and document `GET /health`

- **Date / Commit(s) / PR:** `2026-12-12` · Branch `docs/backend-documentation` (atomic commits pending explicit user approval; PR target: `main`).
- **Tool & model:** Google Antigravity (`Gemini`).
- **Task:** Document the existing `GET /health` endpoint in `docs/openapi.yaml`, write the complete English `README.md` grounded strictly in `src/`, `tests/`, `migrations/`, `scripts/`, and CI/Docker configs, and standardize `AI_USAGE.md` with a consolidated `## Critical evaluation` section.
- **Prompt (faithful paraphrase):** Verify clean working tree and create `docs/backend-documentation` from updated `main`. First report `/health` vs. `docs/openapi.yaml`, discrepancies between `docs/backend_class_diagram.drawio` and `src/`, and inconsistencies/placeholders in `AI_USAGE.md`. After explicit approval, add `GET /health` to `docs/openapi.yaml`, write the complete professional `README.md` (with `ILevelExistencePort` as the ISP example, full `LoggingCommandServiceDecorator` details, real SOLID snippets, and verified links), and standardize `AI_USAGE.md` with a strictly evidenced `## Critical evaluation`, without touching source code, tests, migrations, scripts, diagrams, or committing/pushing.
- **Result:** Updated `docs/openapi.yaml` (+`health` tag, `GET /health` `200`/`500`, `HealthResponse` schema), rewrote `README.md` in full English aligned with the real codebase, and standardized Entries #01–#17 plus `## Critical evaluation` in `AI_USAGE.md`.
- **Team decisions & modifications:**
  - Removed two stale local untracked backup files (`seeds/levels/sort/9 - copia.json`, `seeds/levels/sort/10 - copia.json`) with explicit user confirmation before branching.
  - Kept diagram updates (`.drawio`/`.svg`/`.png`) out of scope for a dedicated follow-up PR and noted that explicitly in `README.md`.
  - Audited every historical entry's PR number and commit hash against `git log --oneline`, removing all leftover placeholders and draft notes.
- **Verification & lessons / limitations:** Validated `docs/openapi.yaml` YAML syntax and `$ref` resolution, verified every relative Markdown file link in `README.md` and `AI_USAGE.md`, and ran `npm run typecheck`, `npm run lint`, `node scripts/check-clean-architecture.mjs`, `npm test`, `git diff --check`, and `npx commitlint` on the proposed commit messages.

### Entry #18 — Align backend UML class diagram with `src/` and create Clean Architecture layers diagram

- **Date / Commit(s) / PR:** `2026-12-12` · Branch `docs/backend-diagrams` stacked on `docs/backend-documentation` (atomic commits pending explicit user approval; PR target: `docs/backend-documentation` / `main`).
- **Tool & model:** Google Antigravity (`Gemini`).
- **Task:** Update `docs/backend_class_diagram.drawio` to achieve 1:1 alignment with `src/` and explicitly annotate GoF design patterns with UML stereotypes (Section 4.1), and create the initial editable four-ring Clean Architecture layers diagram in `docs/backend-clean-architecture.drawio` (Section 4.2).
- **Prompt (faithful paraphrase):** Create stacked branch `docs/backend-diagrams` from `docs/backend-documentation`, run a complete inventory of `src/` against `docs/backend_class_diagram.drawio`, and present the exact renames, missing components, GoF stereotypes, and Clean Architecture four-ring layout before editing. After explicit approval, update `docs/backend_class_diagram.drawio` (preserving layer palette, `parent="1"`, `page="0"`, `overflow=fill;`, GoF stereotypes `«Decorator»`, `«Command»`, `«Strategy»`, `«Adapter»`, `«Factory Method»`, ISP `ILevelExistencePort`, updated `LoggingCommandServiceDecorator`, `GetGameProgressUseCase`, migrations, seeder, CORS, routes, and GoF legend/notes), create `docs/backend-clean-architecture.drawio` (using a soft Layer 3 ring tint `#D6E0EB` with solid `#1E3A5F` adapter boxes for arrow legibility), record `Entry #18` in `AI_USAGE.md`, remove all temporary scripts, and verify XML validity, edge integrity, symbol coverage, architecture guard, unit tests, and Commitlint without touching code or exporting images.
- **Result:** Updated `docs/backend_class_diagram.drawio` (128 vertices including all missing Layer 2/3/4 classes, ISP `ILevelExistencePort`, GoF stereotypes, GoF legend block, and AOP/Option B UML notes), created `docs/backend-clean-architecture.drawio` (4 concentric rings, external systems, inward Dependency Rule arrows, boundary-crossing mini-flow, and Port vs. Adapter legend), and added this `Entry #18` to `AI_USAGE.md`.
- **Team decisions & modifications:**
  - Applied UML stereotypes strictly for `«interface»` and real GoF design patterns (`«Decorator»`, `«Command»`, `«Strategy»`, `«Adapter»`, `«Factory Method»`), omitting DDD stereotypes (`«Entity»`, `«ValueObject»`, `«AggregateRoot»`).
  - Rewired `SyncProgressUseCase` and `GetLeaderboardUseCase` to the segregated `ILevelExistencePort` (ISP) and added `ILevelRepository ──▷ ILevelExistencePort`.
  - Used a soft blue tint (`#D6E0EB`) for the Layer 3 ring background in `docs/backend-clean-architecture.drawio` while keeping solid dark blue (`#1E3A5F`) on the Layer 3 adapter boxes so inward dependency arrows remain clearly legible.
  - Deferred visual polishing and `.svg`/`.png` exports (as well as `README.md` image links) to a subsequent visual-refinement pass.
- **Verification & lessons / limitations:** Validated both `.drawio` files programmatically with Node for well-formed XML, unique cell IDs, valid `source`/`target` edge references, 100% presence of core `src/` classes/interfaces, and all five GoF stereotypes; ran `node scripts/check-clean-architecture.mjs`, `npm test`, `git status --short`, `git diff --check`, and `npx commitlint` on the proposed commit messages. All temporary helper scripts were removed after verification. Limitation: final visual routing and SVG/PNG export will be inspected manually in diagrams.net before updating `README.md`.

### Entry #19 — Store the best Hexa Merge tile in player progress

- **Date / Commit(s) / PR:** `2026-12-13` · Branch `feat/merge-best-tile` (local commits, not pushed; PR target: `main`).
- **Tool & model:** Claude Code (`Claude Opus 5.5`).
- **Task:** Extend the progress contract so Hexa Merge stores and returns the highest tile a player has reached, for the app's new 256 goal with endless play after it.
- **Prompt (faithful paraphrase):** Read the progress contract in `docs/openapi.yaml` and `src/`, and change it as needed to store and return Merge's best tile, keeping old records loadable. Write a failing test first for each rule, run the backend lint, build and test suites, and do not push.
- **Result:** `ScoreEntry` accepts an optional `bestTile` (integer, at least 2), valid only for `merge`; a `lines` entry with it returns `422 ENTRY_TYPE_MISMATCH`. `ScoreRecord` keeps `bestTile = max(bestTile, entry.bestTile)` without moving `achievedAt`, which still follows `bestScore`. Migration `002_merge_best_tile.sql` adds a nullable `score_progress.best_tile` column, so existing rows read as `null`, and the upsert keeps the higher value with `GREATEST`. `docs/openapi.yaml` adds a `MergeRecord` schema (`bestTile: integer | null`) for `gameId` `merge`; `lines` keeps `ScoreRecord` without the field.
- **Team decisions & modifications:** Pending user review.
- **Verification & lessons / limitations:** RED observed for the record merge, use-case validation and SQL adapter tests before implementation. `npm run typecheck`, `npm run lint`, `npm run build`, `npm run check:architecture` and `npm test` (137 tests) passed. `npm run db:migrate` and `npm run test:integration` (75 tests) passed against a temporary PostgreSQL 16 container on port 55432. The `MigrationRunner` unit tests now cover every migration file instead of assuming one. The app must reach a backend with this change before it sends `bestTile`, because older backends reject unknown entry fields with `400`.

---

### Entry #19 — Restyle the backend diagrams to match the game client and export them

- **Date / Commit(s) / PR:** `2026-12-13` · Branch `docs/diagram-style` from `main`.
- **Tool & model:** Claude Code (`Claude Opus`).
- **Task:** Make both backend diagrams visually consistent with the game client's diagrams, check that the class diagram is legible, export PNGs and show them in `README.md`.
- **Prompt (faithful paraphrase):** Go through the backend diagrams so they are aesthetically consistent with the app's diagrams, and check that the class diagram is legible, opening the images if necessary.
- **Result:** Rebuilt `docs/backend-clean-architecture.drawio` in the client's layer style (layer colors, white Courier New chips, inward dependency arrows). Recolored `docs/backend_class_diagram.drawio` with the client's class-diagram palette (adapters `#D5E8D4`/`#82B366`, notes `#FFF9B2`, dark text, neutral edges), rerouted 23 edges and moved two overlapping boxes. Exported `docs/images/backend-clean-architecture.png` and `docs/images/backend-class-diagram.png` and replaced the Mermaid sketch and the pending-PR note in `README.md` with both images and links to the editable sources.
- **Team decisions & modifications:** The layer diagram lists only classes that exist in `src/`; `ILevelFileSource` is drawn in infrastructure because it is declared in `LevelSeeder.ts`.
- **Verification & lessons / limitations:** `xmllint --noout` passed on both files. An edge-crossing checker over the SVG export went from 48 crossings to 0 on the class diagram. Full-size crops of both PNGs were inspected visually. Large PNG exports from the draw.io CLI were truncated, so the images were exported through a cropped PDF.

---

## Critical evaluation

### 1. Approximate percentage of AI-assisted code

Across `hexablock-suite-backend`, approximately **60%–70% of the initial TypeScript, SQL, test boilerplate, and documentation text** was generated with AI assistance under a strict human-in-the-loop workflow (Spec-Driven Development + pre-edit design reviews). However, **100% of architectural boundaries, API contract decisions, acceptance criteria, code reviews, and merge approvals were owned and directed by the team**:
- **Layer 1 & 2 (Domain & Application — ~55% AI draft / 45% human design & revision):** Every port, generic abstraction (`ProgressRecord<TEntry>`, `StoredLevel<TConfig>`, `ICommandService`, `ILevelExistencePort`), validation rule, and AOP boundary was specified and audited by the team before and after generation.
- **Layer 3 & 4 (Adapters, SQL, Express, Infrastructure — ~70% AI draft / 30% human review & correction):** AI accelerated repetitive DTOs, mappers, parameterized SQL adapters, Express routes, and CI YAML, while the team enforced DIP (`ISQLDatabaseClient`), security boundaries, and provider neutrality.
- **Tests & Documentation (~70% AI draft / 30% human review & refinement):** AI scaffolded AAA specs, Testing API Builders, and Object Mothers rapidly once the team enforced strict three-layer decoupling and selective database cleanup.

### 2. Cases where AI produced incorrect or suboptimal results (evidenced in repository history)

1. **Collapsed Clean Architecture Layers 3 and 4 (Entry #02):** An early Gemini scaffolding draft merged Interface Adapters and Infrastructure into one folder. *Detection & fix:* Caught by the team against Section 3.4 of the project brief and corrected to four explicit layers (`domain`, `application`, `adapters`, `infrastructure`), later enforced automatically by `scripts/check-clean-architecture.mjs`.
2. **Test architecture coupling to Object Mothers and fake doubles (Entries #03 and #05):** Early unit/integration drafts imported `HealthStatusMother` directly inside specs and exposed `FakeSQLDatabaseClient` publicly on Builders. *Detection & fix:* Caught during user review; Mothers were restricted to Builder `given...` methods and all test doubles were made `private readonly` inside Builders.
3. **Contract and XML defects in the initial UML diagram (Entry #04):** Without full file contents, Gemini invented email-based auth and incompatible `HealthStatus` fields, placed transport `schemaVersion` inside Domain `StoredLevel`, and produced truncated/misformatted draw.io XML. *Detection & fix:* Caught by supplying exact source files and inspecting rendered output in draw.io; realigned 1-to-1 with `docs/openapi.yaml`, moved `schemaVersion` to Layer 3 DTOs, and flattened XML to `parent="1"` / `page="0"`.
4. **Vulnerable initial dependency versions and lint/type regressions (Entries #03, #06, #08, #15):** Initial dependency picks introduced 8 `npm audit` vulnerabilities (fixed by upgrading Vitest to `5.1.2` and Zod to `4.6.7`); Express request typing used a disallowed `namespace` (fixed with module augmentation); `LevelSeederBuilder` hit `TS2345` on a narrowed `StoredLevel` map (fixed by widening to `StoredLevel<unknown>`). *Detection & fix:* Caught immediately by `npm audit`, `npm run lint`, and `npm run typecheck`.
5. **Post-merge CI guard regression and missing Commitlint scope (Entry #07):** After merging `main` into `feat/core-errors-aop-jwt`, `jwtProtectedLayers` and `forbiddenJwtImports` were dropped from `scripts/check-clean-architecture.mjs`, and a `docs(ai)` commit failed `commit-lint`. *Detection & fix:* Caught by GitHub Actions CI runs `47025204510` and `47033662534`; fixed in commits `1f3e596` and `016da0e`.
6. **Repository & guard edge-case defects in Auth (Entry #08):** The pre-edit plan omitted `SQLUserRepositoryAdapter`; the initial BCrypt architecture scan ran inside the relative-import loop (risking missed files); and `SQLUserRepositoryAdapter.save()` silently returned the input entity when `INSERT ... RETURNING` returned no row. *Detection & fix:* Caught during pre-edit and code review; fixed with a dedicated scan pass and an explicit error throw covered by unit tests.
7. **Domain geometry and test-assertion mistakes in Levels (Entry #10):** An initial axial board-shape test expected 9 cells for radius 1 instead of 7, and a test Builder destructured `getKey()` off `StoredLevel` (losing `this`). *Detection & fix:* Caught immediately by failing unit tests and corrected.
8. **Broken domain abstraction and missing AOP auth in Progress (Entry #11):** The first Progress draft replaced the approved abstract generic `ProgressRecord<TEntry>` with a type union, placed merge logic in SQL instead of `SyncProgressUseCase`, and omitted `AuthorizationCommandServiceDecorator` on both GET use cases. *Detection & fix:* Caught during coordinator review before commit and rewritten to match the approved design.
9. **Leaderboard mapper leakage and weak empty-page test (Entry #13):** `LeaderboardMapper` initially serialized any defined metric field instead of strictly selecting by `gameId`, and the integration test simulated an empty page using `offset` instead of a genuinely empty level (`total: 0`). *Detection & fix:* Caught in review and fixed with game-scoped mapping and a true empty-ranking integration assertion.

### 3. Team reflection on impact on productivity and code quality

- **Impact on productivity:** Pairing contract-first design (`docs/openapi.yaml`) with role-scoped AI workflows (`.codex/agents/`) significantly accelerated vertical-slice delivery across all 10 endpoints, PostgreSQL migrations, the idempotent seeder, CORS middleware, and 200+ automated unit/integration tests. Rather than spending time on repetitive boilerplate (DTOs, mappers, SQL parameter binding, test builders), the team focused on invariants, edge cases, and architecture.
- **Impact on code quality:** AI alone regularly drifted from architectural rules when left unconstrained (collapsing layers, leaking test doubles, pushing domain logic into SQL, or skipping decorators). Combining AI generation with **mandatory pre-edit plans**, **automated gates** (`check-clean-architecture.mjs`, strict TypeScript, ESLint, Commitlint, PostgreSQL 16 CI integration tests), and **human review** turned AI into a reliable engineering multiplier while keeping the codebase clean, modular, and maintainable.
