# AI Usage

This document records how generative AI tools are used in this repository, as required by the course
guidelines (section 7). The team remains responsible for every line of code, whether or not it was
AI-assisted.

## Tools

| Tool | Model / version | Role in the workflow |
| ----- | ----- | ----- |
| Claude Code | Claude Opus 5.5 | API contract design and repository setup |
| Google Gemini | Gemini 3.1 Pro | Architectural mentoring, backend class diagram design, backend agent guidelines (`AGENTS.md`, `docs/ORCHESTRATOR.md`), Codex role profiles and Git workflow alignment |
| GitHub Copilot SDK in VS Code | gpt-6-luna | Backend scaffolding implementation, testing, validation and documentation |
| Google Antigravity | Gemini | TypeScript code implementation, unit and integration testing, and terminal/Docker verification under `.codex/agents/` workflows |

## Usage log

### 1. Define the API contract and create the repository

- **Date:** 2026-11-30.
- **Tool:** Claude Code (Claude Opus 5.5).
- **Prompt (faithful English paraphrase of successive requests):** Can the backend start before the
  client's application layer exists? Work on the shared contracts: progress, level format and the API.
  Then create the backend repository on my account, invite the same collaborators and leave the
  infrastructure for later.
- **Discussion:** Claude Code noted that the backend depends on the data exchanged with the client, not on
  the client's use cases, so the contracts could be agreed first. It also noted that the client's design
  saved one progress entry per game, while the course brief requires one progress entry per player and
  variant.
- **Team decisions:**
  - The server keeps one record per player and `gameId` and merges each entry from the client, keeping
    the best result.
  - Hexa Sort leaderboards rank by fewest moves; the client adds `moves` to its Sort result.
  - The Hexa Fit score combines moves and time into 10–100 points, and stars come from fixed cuts on
    that score. The user accepted Claude Code's formula as a starting point that can change later.
  - Each Hexa Sort level defines its color palette and may define stacks already on the board.
  - Reading levels is public; progress and leaderboards require a session, as the brief requires for
    those use cases.
- **Delivery:** `docs/openapi.yaml` with authentication, progress, leaderboard and level endpoints, plus
  this README, the license, the pull request template and `.gitignore`.
- **Verification:** The YAML parsed with `js-yaml`, and all 66 internal references resolved. Operation ids
  were unique and every path parameter was declared. Twenty-one valid and invalid examples were checked
  against the schemas with `ajv`, and all gave the expected result. `date-time` formats were not
  validated, and no official OpenAPI validator was run.
- **Open points:** Removing `RunID` from the client is pending the confirmation of the teammate who
  introduced it.

### 2. Configure backend agent guidelines, orchestrator and role profiles

- **Date / commit:** 2026-11-30. `chore(agents): configure backend agent workflow and orchestrator` and `chore(agents): add three-layer test architecture guidelines`.
- **Tool:** Google Gemini (Gemini 3.1 Pro).
- **Prompt (faithful English paraphrase of successive requests):** Help me create `AGENTS.md` and an
  orchestrator guide oriented to the backend, following the semester project brief and using the client
  repository's files as a base. Tell me where to place them and how to name the branch and commits,
  considering another agent will initialize the project on the same branch. Also reference the project
  brief and AI usage template inside the backend, adapt the three `.codex/agents/*.toml` profiles to the
  backend, add the three-layer test architecture (Clean Tests, Testing API and Object Mother) to the
  agent guidelines, and update `AI_USAGE.md`.
- **Team decisions and revisions:**
  - Normalized the orchestrator filename to `docs/ORCHESTRATOR.md` (in English) and avoided external
    relative paths (`../../`) so every reference resolves inside `hexablock-suite-backend`.
  - Versioned `docs/references/Enunciado_ProyectoSemestral_HexaBlockSuite_v1.0_2026-10-23.html` and
    `docs/references/plantilla de IA.md` inside the backend repository and linked them from `AGENTS.md`
    and `docs/ORCHESTRATOR.md`.
  - Adapted `.codex/agents/designer.toml`, `.codex/agents/implementer.toml` and
    `.codex/agents/ai_usage_reviewer.toml` to Node.js + TypeScript, Clean Architecture (4 explicit
    layers), `gameId`-parameterized endpoints, `docs/openapi.yaml` and AAA unit/integration tests.
  - Added the three-layer test architecture (`it` specs + Testing API/Builders in
    `tests/support/builders/` + Object Mothers in `tests/support/mothers/`) to `AGENTS.md` and
    `.codex/agents/implementer.toml` to prevent structural coupling and fragile tests.
  * Adopted branch `chore/backend-init-setup` with separate commits for agent setup, project scaffolding
    and AI usage logging.
- **AI output corrected during review:** In an earlier scaffolding draft, Gemini collapsed Clean
  Architecture layers 3 and 4 into a single folder (`src/adapters` or `src/infrastructure`). The team
  caught this against Section 3.4 of the project brief and restored the four explicit layers
  (`src/domain/`, `src/application/`, `src/adapters/`, `src/infrastructure/` + `src/main.ts`).
- **Delivery:** `AGENTS.md`, `docs/ORCHESTRATOR.md`, `.codex/agents/designer.toml`,
  `.codex/agents/implementer.toml`, `.codex/agents/ai_usage_reviewer.toml` and this `AI_USAGE.md` entry.
- **Verification and limitations:** Reviewed structurally against `docs/openapi.yaml`, `README.md`
  branch/commit conventions and Section 7 of the project brief. Because Gemini operated without direct
  write access to the local repository, TOML parsing (`tomllib`), Markdown link resolution and
  cross-reference checks (`git grep`) remain to be executed locally on `chore/backend-init-setup` before
  committing.

### 3. Scaffold the backend runtime, health check and quality gates

- **Date / Commits:** 2026-12-01. The approved atomic commit sequence is:
  1. `fix(agents): rename AGETS.md to AGENTS.md`
  2. `chore(setup): configure TypeScript, ESLint, Commitlint and env template`
  3. `ci(quality): add GitHub Actions workflow and Clean Architecture guard`
  4. `feat(health): scaffold Clean Architecture layers and ICommandService AOP decorator`
  5. `test(health): add three-layer unit tests, AOP tests and HTTP integration test`
  6. `docs(setup): update README and record backend scaffolding in AI_USAGE.md`
- **Tool and model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Prepare the Node.js + TypeScript backend on `chore/backend-init-setup` for later
  implementation of the accepted OpenAPI contract, with strict Clean Architecture boundaries,
  automated quality checks and provider-neutral cloud configuration.
- **Prompt (faithful English paraphrase):** Read the repository agreements, orchestrator guide, AI usage
  log and OpenAPI contract. Before editing, report the active branch, detected stack, proposed file tree,
  HTTP framework recommendation and verification commands, then wait for approval. After approval,
  implement only the agreed scaffolding: Node.js 22.12+, strict TypeScript, four Clean Architecture
  layers, environment validation, a health-check use case and port, Swagger UI, consistent HTTP errors,
  the three-level test architecture and GitHub Actions. Do not edit `docs/openapi.yaml`, implement
  business endpoints or database migrations, add Render-specific configuration or Neon SDKs, include
  real secrets, commit or push. The team then clarified the generic `ICommandService<TCommand,
  TResult = void>` decorator convention, required the composition root to be the only place that wraps
  the use case, and corrected the test dependency rule so specs use builders and builders obtain test
  data from Object Mothers. After accepting the result, record the work and propose atomic commits.
- **Team decisions and revisions:**
  - Keep four explicit layers: `src/domain/`, `src/application/`, `src/adapters/` and
    `src/infrastructure/`, with `src/main.ts` as the composition root. Dependencies point inward.
  - Follow the Mark Seemann Decorator convention: `ICommandService<TCommand, TResult = void>` defines
    `execute(command)`, `HealthCheckUseCase` implements `ICommandService<void, HealthStatus>`, and
    `LoggingCommandServiceDecorator` logs input, output, duration and errors. Only `src/main.ts`
    assembles the decorator; `HealthController` depends on the interface.
  - Enforce the three-level test architecture: readable AAA specs, Testing API/builders that own stubs,
    and Object Mothers that create data. Specs must not import or call Object Mothers; builders invoke
    them from `given...` methods.
  - Add CI for pull requests and pushes to `main`, with commit linting, a Clean Architecture import
    guard, and automated typecheck, lint, build and coverage jobs.
  - Validate `PORT`, `DATABASE_URL`, `JWT_SECRET` and `NODE_ENV` with Zod, use placeholders only in
    `.env.example`, and avoid Render- or Neon-specific SDK/configuration. Leave `docs/openapi.yaml`
    unchanged; its current contract does not define `/health`.
  - Rename the existing misspelled `AGETS.md` to `AGENTS.md`, as repository documentation expects.
- **AI output corrected during review:**
  1. The first test draft had unit and integration specs import and call `HealthStatusMother` directly.
     The user identified the dependency-rule violation. The builders now invoke the Mother inside their
     `given...` methods, and the specs depend only on builders.
  2. The first typecheck found `TS2345` in the generic logging test builder (`TResult` was not assignable
     to `Awaited<TResult>`). The fake command service was updated to use an explicitly typed promise.
  3. The first lint run found six errors: undefined CommonJS/Node globals and the unused `_command`
     parameter. The ESLint config and imports were corrected, after which lint passed.
  4. The initial dependency audit reported 8 vulnerabilities (5 moderate, 1 high and 2 critical) in the
     selected test/validation dependency versions. Vitest and its coverage provider were upgraded to
     5.1.2 and Zod to 4.6.7; a clean install and the final audit reported zero vulnerabilities.
  5. The first hook test invocation resolved `bash` to an unavailable WSL executable on Windows. The
     hook was rerun through Git for Windows Bash and produced the expected pass/reject results.
- **Outcome:** Added the Node.js/TypeScript package and lockfile, strict compiler and lint configuration,
  Commitlint/Husky hook, `.env.example`, CI workflow, architecture guard, the four-layer health-check
  scaffold, Swagger UI at `/api/docs`, the global error response and unit/HTTP integration tests.
  Updated the README and corrected the `AGENTS.md` filename. No business endpoints, schema/migrations,
  vendor-specific deployment files or real credentials were added.
- **Verification:** Ran on Node.js 24.16.0 and npm 11.13.0.
  - `npm ci` completed successfully: 351 packages added, 352 audited, 0 vulnerabilities.
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `node scripts/check-clean-architecture.mjs` passed. A temporary probe importing `express` from
    `application` was rejected with exit code 1, then removed.
  - `npm run test:coverage` passed: 3 test files and 5 tests; statements/lines 65.38%, functions
    63.15%, branches 0%.
  - `npm run build` passed.
  - The actual Husky hook accepted `chore(setup): test message` (exit 0) and rejected
    `chore: test message` with `scope may not be empty` (exit 1).
  - All six proposed atomic commit messages passed the actual `commit-msg` hook.
  - `npm audit` reported 0 vulnerabilities, and `git diff --check` passed. The SHA-256 of
    `docs/openapi.yaml` was unchanged.
- **Limitations:** The checks ran locally on Node.js 24.16.0, not on the minimum Node.js 22.12 runtime.
  The health driver is intentionally static and does not check database connectivity; authentication,
  business endpoints, persistence, migrations and deployment were not implemented. The final clean
  install still warned that `git-raw-commits@4.0.0` is deprecated and ESLint 9.39.5 is no longer
  supported. No push was made.
- **Lessons learned:** Keep each test layer dependent only on the next abstraction: specs call builders,
  builders use Object Mothers for valid data, and stubs stay inside builders. Verify architecture guards
  with both allowed and forbidden imports, and confirm the exact tool/model and validation evidence
  before recording AI-assisted work.

### 4. Design the backend Clean Architecture class diagram

- **Date / Proposed commit:** 2026-12-01 – 2026-12-02. `docs(architecture): add backend class diagram` 
- **Tool and model:** Google Gemini (exact model version to be confirmed against the `## Tools` table
  before committing).
- **Task:** Design the complete backend UML class diagram in editable `.drawio` XML format, aligned
  with `docs/openapi.yaml`, `README.md`, the client app's partial diagram, the semester project brief
  and the existing TypeScript scaffolding in `src/`.
- **Prompt (faithful English paraphrase of successive requests):** Based on the client app's partial
  diagram, the semester project brief, `README.md` and the backend repository structure, generate a
  complete draw.io-importable class diagram for the backend following Clean Architecture and the
  Dependency Rule strictly: color-code Domain (yellow), Application (purple, with ports, use cases
  and aspects implementing `ICommandService`), Interface Adapters (dark blue: controllers, DTOs and
  mappers) and Infrastructure (light blue); evaluate whether an authentication/authorization AOP
  aspect belongs in the backend or only in the client app; include accurate method signatures,
  attributes and relationships; and ask for source files if implementation details are missing. After
  supplying `docs/openapi.yaml`, `README.md` and existing `src/` files, iterate on the diagram to:
  remove large layer background boxes in favor of a color legend; make relationship lines and
  arrowheads larger and clearer; route connectors without crossing class boxes; move repository
  implementations into Layer 3 behind a database client interface (Option B); fit class boxes and
  internal `<hr>` dividers cleanly; remove DDD stereotypes; and place every attribute and method on
  its own line. Split the final XML into two parts to avoid output failures. Clarify design questions
  regarding `User.getPasswordHash()`, `ProgressRecord.merge()`, `StoredLevel.schemaVersion` and
  `updatedAt`, Clean Architecture layer-skipping, SQL vs. NoSQL/SQLite persistence boundaries and
  method-level generics (`query<TRow>(sql, params)`).
- **Team decisions and revisions:**
  - **Backend Authorization AOP Aspect:** Confirmed that `AuthorizationCommandServiceDecorator<TCommand
    extends IAuthorizedCommand, TResult = void>` belongs in Backend Layer 2 (Application) as the real
    security trust boundary alongside `LoggingCommandServiceDecorator`, while `JwtAuthMiddleware` in
    Layer 4 extracts `AuthPrincipal` from HTTP headers.
  - **Alignment with `docs/openapi.yaml` and existing `src/` code:** Standardized on `Username`-based
    authentication (no email), exact `HealthStatus` (`{ status: 'ok' }`), `ILoggerPort` (`info`/`error`
    with `context`), static mapper methods matching `HealthMapper.toResponse`, all 10 use cases
    (including `GetAllProgressUseCase`, `GetLevelUseCase` and `PutLevelUseCase`), `IRankingPolicy`
    and `ILevelValidator<TConfig>` Strategy hierarchies, and the 7 OpenAPI domain error codes.
  - **Persistence adapters in Layer 3 (Option B):** Following Section 3.4 of the project brief and
    team review of Layer 4 $\rightarrow$ Layer 2 dependencies, moved `UserRepositoryAdapter`,
    `ProgressRepositoryAdapter`, `LeaderboardRepositoryAdapter` and `LevelRepositoryAdapter` into
    Layer 3 (Interface Adapters), implementing Layer 2 ports and depending on `IDatabaseClient`
    (Layer 3), which is implemented by `PostgresDatabaseClient` in Layer 4 (Adapter + DIP).
  - **Transport vs. Domain boundary (`schemaVersion`):** Kept `updatedAt: Date` in Domain
    (`StoredLevel`) to support `updatedSince` filtering, and moved `schemaVersion: 1` exclusively to
    Layer 3 DTOs (`LevelRequestDto`, `StoredLevelResponseDto`).
  - **UML and visual conventions:** Removed large layer background containers in favor of a top color
    legend, removed DDD stereotypes (`<<Entity>>`, `<<ValueObject>>`, `<<AggregateRoot>>`), enforced
    one attribute/method per line, and routed connectors through dedicated corridors.
- **AI output corrected during review:**
  1. **Contract and source-file mismatch in the initial draft:** Because the initial repository archive
     only exposed file metadata, Gemini's first `.drawio` draft invented incompatible details
     (email-based login, `HealthStatus` with `database`/`timestamp`, `ILoggerPort.warn`, `commandName`
     in `LoggingCommandServiceDecorator`, HTTP request/response wrappers, and missing
     `GetAllProgressUseCase`/`GetLevelUseCase`). *How it was caught:* Gemini flagged the missing file
     contents and the user supplied `docs/openapi.yaml`, `README.md` and the current `src/` files.
     *How it was corrected:* Every class, DTO, error code and method signature was realigned 1-to-1
     with the OpenAPI contract and TypeScript source files.
  2. **Truncated XML and vertical rendering artifact in draw.io:** The second XML draft cut off
     mid-edge (`e-l2-l1-val`) without closing tags and combined nested `swimlane` containers with
     `parent="1"` edges and `page="1"` pagination, causing draw.io to display a giant vertical
     transparent line. *How it was caught:* The user opened the file in draw.io and reported the visual
     defect. *How it was corrected:* Flattened all elements to `parent="1"`, disabled page pagination
     (`page="0"`), removed background containers and delivered complete XML.
  3. **False-positive refusals and UML formatting defects:** Gemini triggered false-positive refusals
     when attempting to regenerate the full diagram in one response, and its fourth draft had oversized
     boxes with short `<hr>` dividers (missing `overflow=fill;`), unwanted DDD stereotypes, and
     multiple attributes/methods separated by `|` on single lines. *How it was caught:* The user
     inspected the rendered diagram in draw.io, shared screenshots (`ICommandService` and refusal
     screens) and requested splitting the XML into two parts. *How it was corrected:* Delivered the
     complete XML in two cleanly joinable parts with `overflow=fill;`, tightened box sizes, no DDD
     stereotypes and one member per line.
  4. **Serialization field placed in Domain (`schemaVersion`) and SQL-specific interface naming:**
     Gemini initially placed `schemaVersion: 1` inside Domain `StoredLevel` and named the SQL gateway
     `IDatabaseClient` with a `sql: string` parameter. *How it was caught:* The user questioned whether
     `schemaVersion` belonged in the domain model and asked whether migrating to MongoDB would break
     `IDatabaseClient`. *How it was corrected:* `schemaVersion` was moved to Layer 3 DTOs in the v5
     XML; for `IDatabaseClient`, Gemini clarified that Layer 2 repository ports are the SQL/NoSQL
     boundary and recommended renaming `IDatabaseClient` to `ISqlDatabaseClient` (and adapters to
     `Sql*RepositoryAdapter`) if the team wants explicit SQL naming in the diagram.
- **Outcome:** Produced the two-part editable `.drawio` XML (v5) covering all four Clean Architecture
  layers, 10 use cases, 2 AOP decorators over `ICommandService`, Layer 3 repository adapters with
  `IDatabaseClient`, Layer 4 Express/PostgreSQL/JWT/bcrypt drivers and the full Domain model aligned
  with `docs/openapi.yaml`.
- **Verification:** Structural alignment was reviewed in conversation against `docs/openapi.yaml` and
  the uploaded `src/` files. Because Gemini operated without direct local repository access, local
  XML validation, visual inspection of the assembled v5 `.drawio` file in diagrams.net, SVG/PNG
  export and Commitlint hook checks remain to be executed by the user before committing.
- **Limitations and open points:**
  - The two XML parts must be concatenated manually into a single `.drawio` file and visually verified
    in diagrams.net.
  - Optional naming/encapsulation refinements discussed remain open for team decision before final
    diagram freeze: renaming `IDatabaseClient` to `ISqlDatabaseClient` (and adapters to
    `Sql*RepositoryAdapter`), and optionally replacing `User.getPasswordHash()` with
    `verifyPassword(plainPassword, hasher)` + `toPersistence()`.
  - No source code was modified and no automated test suite was executed during this design session.
- **Lessons learned:** Supplying the exact OpenAPI specification and existing TypeScript files upfront
  eliminates speculative diagram drift. In draw.io XML, flat `parent="1"` coordinates, `page="0"` and
  `overflow=fill;` prevent divider and routing glitches, while splitting large XML outputs avoids
  truncation. Finally, distinguishing Layer 2 repository ports (true SQL/NoSQL boundary) from a Layer
  3 SQL client interface keeps DIP and ISP honest.

### 5. Implement provider-neutral PostgreSQL persistence for PR #1A

- **Date / PR:** 2026-12-02 — PR #1A (`feat/core-postgres-db`); commits have not been created.
- **Tool and model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Implement the PostgreSQL persistence foundation, idempotent initial schema, real database
  health check, local Docker service and PostgreSQL-backed CI integration tests on
  `feat/core-postgres-db`, without adding provider-specific deployment configuration or business
  repositories.
- **Prompt (faithful English paraphrase):** Read the repository agreements, orchestrator guide, AI
  usage log and OpenAPI contract. Before editing, report the active branch, current infrastructure
  files, proposed file list and how unit tests would remain independent of Docker. After explicit
  approval, implement the SQL port and PostgreSQL client, idempotent polymorphic migrations, database
  health check, graceful HTTP/database shutdown, local PostgreSQL Compose service, CI service and
  isolated unit/integration tests. Do not edit `docs/openapi.yaml`, add authentication or business
  repositories, commit, push or include real credentials. During review, the user additionally required
  the `users.role` column and SQL constraint/index refinements, private test Builder clients, a clean
  PostgreSQL restart and final verification.
- **Team decisions and review adjustments:**
  - Use Option B (Adapter + DIP): `ISQLDatabaseClient` is the Layer 3 persistence boundary, while
    `PostgresDatabaseClient` is the Layer 4 PostgreSQL adapter/Humble Object. The adapter layer does
    not import `pg` or Express.
  - Keep `game_id` polymorphic and unconstrained to a fixed game list. Store generic level `board` and
    `config` values as JSONB. Make the initial DDL idempotent with `CREATE TABLE IF NOT EXISTS` and
    `CREATE INDEX IF NOT EXISTS`, preserving OCP for new game variants.
  - Track applied SQL files in `schema_migrations`. Execute each migration file in one
    `ISQLDatabaseClient.query(sql)` call and insert its version afterward; do not split `BEGIN`/`COMMIT`
    across pooled queries, which could use different `pg.Pool` connections.
  - Add `users.role` with the `player` default and `player`/`admin` values; allow duplicate
    `(game_id, level_order)` values and index that ordering instead. Require score and achievement
    timestamps where specified, explicitly guard nullable level scores, and use partial leaderboard
    indexes.
  - Connect PostgreSQL before serving, bind the HTTP listener to `0.0.0.0`, and close the HTTP server
    and pool on `SIGTERM`/`SIGINT`. Configure SSL for `sslmode=require` and production without
    coupling deployment to Render or Neon-specific SDKs.
  - Separate instant unit tests using `FakeSQLDatabaseClient` from real PostgreSQL integration tests
    (Test Trophy). Keep fakes private behind Builders and select `tests/unit/` and `tests/integration/`
    with separate scripts. Build the production migration entrypoint before running it in CI.
- **AI output corrected during review:** The initial unit Builders exposed their fake database client,
  and a spec configured that fake directly. The user identified the structural coupling; both Builders
  now keep the client `private readonly`, expose `given...` methods, and the spec interacts only with
  its Builder.
- **Outcome:** Added the SQL port, pool adapter, migration runner and entrypoint, generic initial schema,
  database-backed health driver and graceful composition-root lifecycle, local Compose PostgreSQL 16,
  PostgreSQL CI service, architecture guard coverage, and unit/integration test support. Updated the
  README and this usage log. `docs/openapi.yaml` was not changed; no business repositories, real
  credentials or `render.yaml` were added. No commit or push was part of the implementation verification.
- **Verification:**
  - `npm run typecheck`, `npm run lint`, `node scripts/check-clean-architecture.mjs`,
    `npm run build` and `npm test` passed. Unit tests: 8 tests in 4 files.
  - `npm run test:coverage` passed: 49.2% statements and 48.38% lines. There are no configured
    coverage thresholds. The composition root and migration CLI entrypoint are excluded from the unit
    coverage denominator; `PostgresDatabaseClient` is also excluded because its pool is exercised by
    PostgreSQL integration tests.
  - The initial integration run had 5 tests in 2 files. After the user's required `users.role` schema
    test was added, the final `npm run test:integration` run passed 6 tests in 2 files against a clean
    PostgreSQL 16 Compose database.
  - After `docker compose down -v` and `docker compose up -d`, `npm run db:migrate` applied the schema
    successfully. `npm run db:migrate:dev` also completed successfully against the same PostgreSQL
    service. The integration suite verified the PostgreSQL client, migration idempotency, four initial
    tables, `users.role` (`text NOT NULL`) and `GET /health` (200). The database indexes were inspected
    in PostgreSQL, including both partial leaderboard indexes.
  - `git diff --check` passed. No root `.env` file is present or listed in Git status; only the
    placeholder `.env.example` exists, and no real credentials were added.
- **Limitations:** Verification used the local PostgreSQL 16 Docker service, not a deployed Render or
  Neon instance. The implementation is provider-neutral but cloud deployment was not configured or
  tested. The implementation handoff preceded the separately approved atomic commits, push and PR steps.
- **Lessons learned:** Keep testing doubles behind the Testing API/Builder boundary. Also verify the
  final integration count after review adds cases, and run migrations against a clean PostgreSQL
  volume when the initial schema changes.

### 6. Implement domain errors, JWT authentication and authorization AOP foundation

- **Date / Commits:** 2026-12-02. The approved atomic commit sequence is:
  1. `feat(domain): add shared game types and domain error hierarchy`
  2. `feat(security): add authorization AOP decorator, JWT service and auth middleware`
  3. `feat(api): map domain errors in HTTP error handler and wire logger`
  4. `ci(quality): forbid jsonwebtoken in domain, application and adapters`
  5. `test(security): add unit and HTTP integration tests for AOP, JWT and error handler`
  6. `docs(docs): record domain errors, JWT and AOP foundation in AI_USAGE.md`
- **Tool and model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Task:** Implement the cross-cutting domain-error, shared-type, JWT security and authorization
  foundation on `feat/core-errors-aop-jwt`, independently of PostgreSQL and Docker, aligned with the
  accepted OpenAPI contract and four-layer Clean Architecture.
- **Prompt (faithful English paraphrase):** Read `AGENTS.md`, `docs/ORCHESTRATOR.md`, `AI_USAGE.md`
  and `docs/openapi.yaml`. Before editing, report the branch, relevant source and error-schema state,
  exact planned files and JWT middleware behavior, then wait for explicit approval. After approval,
  add the seven domain errors and shared types, the application authorization decorator and ports,
  the error response DTO, JWT token service and HTTP middleware, the logger-backed error handler,
  the architecture guard and in-memory unit/HTTP integration tests. Do not edit the OpenAPI contract,
  implement business endpoints, touch persistence or Docker, or commit/push before approval.
- **Team decisions and revisions:**
  - Keep `UserRole` in its own Domain file and keep `GameTypes.ts` limited to `GameId` and
    `LevelGameId`. `DomainError` restores its prototype with `Object.setPrototypeOf` so concrete
    subclasses remain reliable under `instanceof`.
  - Place `AuthorizationCommandServiceDecorator<TCommand, TResult>` in Application as a
    Mark Seemann-style Decorator over `ICommandService`. It checks for a missing principal and an
    unapproved role before delegating. Keep the ISP port `ILevelExistencePort` separate from level
    CRUD.
  - Keep JWT implementation in Infrastructure. `JwtTokenService` verifies the token at runtime,
    including subject and role claims, while `JwtAuthMiddleware` leaves an absent header as a null
    principal and delegates malformed, invalid or expired credentials using `next(new
    UnauthorizedError(...))`. Do not mount authentication globally, so public routes remain usable.
    Type the Express request principal without `any`.
  - Make `ErrorHandlerMiddleware` the single HTTP error formatter and logger: map all seven domain
    error types to their contract HTTP statuses and return the exact `{ error: { code, message,
    details? } }` shape. Omit `details` when absent and include it for `ValidationError`.
  - Follow the three-layer test architecture. Keep mocks/fakes private and readonly inside Builders;
    specs use only Builder `given...`, `when...` and `then...` methods. Do not add trivial isolated
    constructor or enum tests; exercise error inheritance through the decorator, JWT service and
    HTTP error handler.
  - Extend `scripts/check-clean-architecture.mjs` to disallow `jsonwebtoken` in Domain, Application
    and Adapters. Leave `docs/openapi.yaml`, database files, migrations, Docker and business endpoints
    unchanged.
- **AI output corrected during review:** The first lint run rejected a global Express `namespace`
  declaration under `@typescript-eslint/no-namespace`. The request typing was changed to a module
  augmentation of `express-serve-static-core`; the final lint and typecheck both passed.
- **Outcome:** Added the shared domain types and errors, authorization decorator and application
  ports, JWT signing/verification and request middleware, the OpenAPI-shaped error DTO and centralized
  HTTP error mapping, plus encapsulated unit and Supertest integration coverage. `createApp` accepts
  an optional `ILoggerPort`; `main.ts` supplies the shared logger, preserving existing builder calls.
  No PostgreSQL, Docker or business endpoint work was included.
- **Verification:**
  - All six final commit subjects passed `echo "<message>" | npx commitlint` with exit code 0; the
    five technical commits also passed the normal Husky/Commitlint commit hook.
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `node scripts/check-clean-architecture.mjs` passed.
  - `npm run build` passed.
  - `npm test` passed: 7 test files and 24 tests.
  - `npm run test:coverage` passed: 7 test files and 24 tests; statements 82.5%, branches 76.47%,
    functions 83.78% and lines 81.57%.
  - `git diff --check` passed. No `.env` file or secret was found; `.env.example` is the repository's
    existing placeholder template. `docs/openapi.yaml` was not modified.
- **Limitations:** PostgreSQL, Docker, persistence, migrations and the `auth`, `levels`, `progress`
  and `leaderboard` endpoints remain outside this task. Verification above is local; GitHub Actions
  checks are reported separately after PR creation.
- **Lessons learned:** Keep JWT libraries at the outer Infrastructure boundary, authorize commands
  through an application decorator and a principal supplied by middleware, and let one injected
  logger-backed HTTP handler own error formatting. Encapsulated Builders make the tests assert
  observable behavior without coupling specs to doubles or constructors.

### 7. Reintegrate `main` and fix CI validation regressions

- **Date / Commits:** 2026-12-03. Merge commit `f5bc1c0` and follow-up commits:
  `fix(quality): restore JWT architecture guard` (`1f3e596`),
  `fix(auth): restore JWT runtime dependency` (`569612a`),
  `chore(deps): preserve lockfile platform metadata` (`0c53ea2`) and
  `chore(quality): accept ai commit scope` (`016da0e`).
- **Tool and model:** GitHub Copilot coding agent; the exact model is not available in the task
  metadata. GitHub Actions provided CI validation.
- **Task:** Reintegrate the latest `main` changes into `feat/core-errors-aop-jwt`, repair regressions
  identified by CI, and address the later `commit-lint` failure reported for job `144006285891`.
- **Prompt (faithful paraphrase):** Merge the updated base branch, investigate failures in the
  resulting CI run and correct the causes. Later, inspect the `commit-lint` job logs and fix the
  rejected commit scope.
- **Team decisions and revisions:**
  - Preserve the architecture guard against JWT-library imports in Domain, Application and Adapters.
  - Keep `jsonwebtoken` as a production dependency and retain the platform-specific `libc` metadata
    in the lockfile.
  - Accept `ai` in Commitlint's explicit scope allowlist so the existing `docs(ai)` subject conforms
    without rewriting the existing commit.
- **AI-assisted issues corrected during validation:** After the merge, CI reported that
  `jwtProtectedLayers` and `forbiddenJwtImports` were used but undefined in
  `scripts/check-clean-architecture.mjs`; the architecture job also failed at runtime with
  `ReferenceError: jwtProtectedLayers is not defined`. Their declarations were restored. A later
  Commitlint run rejected `docs(ai): preserve authentication work as entry six` because `ai` was
  missing from the scope allowlist. The allowlist was updated to include `ai`.
- **Outcome:** The merge and follow-up commits restored the architecture-guard declarations, the JWT
  runtime dependency and lockfile platform metadata. The current task added the missing Commitlint
  scope to `.commitlintrc.cjs`.
- **Verification:**
  - CI run `47025204510` showed the post-merge architecture guard runtime error and two ESLint
    `no-undef` errors for the missing declarations; its `commit-lint` job passed.
  - CI run `47033662534` passed the architecture guard and all automated-test steps, including
    typecheck, lint, build, migration, unit tests, coverage and integration tests. Its
    `commit-lint` job failed on the pre-fix head commit `0c53ea2`.
  - After adding `ai`, the exact commit range used by the failing job and the rejected `docs(ai)`
    subject both passed local Commitlint validation.
  - `npm ci` completed with zero reported vulnerabilities, `git diff --check` passed, and the
    secret scan found no secrets in `AI_USAGE.md`.
- **Limitations:** The available Actions run tested commit `0c53ea2`, before the Commitlint
  allowlist change. The corrected commit range was validated locally; a subsequent Actions result
  for that change was not available at the time of this entry.
- **Lessons learned:** Validate merge results with both the standalone architecture guard and ESLint,
  and ensure explicit commit-scope allowlists cover scopes already used in repository history.

### Entry #08 — Implement Authentication Endpoints and Refactor Integration Tests

- **Date / Commits:** 2026-12-03. The approved atomic commit sequence is:
  1. `feat(auth): add username value object, user entity and auth use cases`
  2. `feat(auth): add sql user repository, bcrypt hasher and auth routes`
  3. `ci(quality): forbid bcrypt imports outside infrastructure layer`
  4. `test(auth): add unit and postgresql integration tests for auth endpoints`
  5. `refactor(tests): encapsulate integration test infrastructure in builders`
  6. `docs(docs): record auth endpoints and test refactor in AI_USAGE.md`
  All six subjects passed `echo "<message>" | npx commitlint` with exit code 0.
- **Tool and model:** GitHub Copilot SDK in VS Code. The exact model identifier was not available in
  the task/session metadata.
- **Task:** Implement `POST /auth/register` and `POST /auth/login` on `feat/auth-endpoints` using
  the four Clean Architecture layers and the unchanged `docs/openapi.yaml` contract, then refactor
  PostgreSQL and HTTP integration tests to use the three-layer Spec/Testing API/Object Mother
  architecture.
- **Prompt (faithful paraphrase):** Read `AGENTS.md`, `docs/ORCHESTRATOR.md`, `AI_USAGE.md`,
  `docs/openapi.yaml` and the Auth classes in `docs/backend_class_diagram.drawio`. Before editing,
  report the active branch, exact Auth HTTP contract, planned files and integration-row cleanup
  strategy, then wait for approval. After approval, implement registration/login, BCrypt hashing,
  JWT issuance, SQL persistence, validation and tests. The user clarified the required SQL repository
  adapter and its PostgreSQL `23505` mapping, exact error messages, `crypto.randomUUID()` IDs and
  backward compatibility for `createApp`. A later request required the entire integration suite to
  put HTTP/SQL setup and assertions behind Builders and to keep the ErrorHandler/JWT middleware
  specs unchanged. Do not edit the OpenAPI contract or levels/progress/leaderboard endpoints, and do
  not commit or push until explicitly authorized.
- **Team decisions and revisions:**
  - Keep `docs/openapi.yaml` authoritative and unchanged. Validate usernames as 3–20 ASCII
    letters/digits/underscores and passwords as 8–72 characters; return contract-shaped validation
    details and the exact `USERNAME_TAKEN` and `INVALID_CREDENTIALS` messages.
  - Use `bcryptjs`, a configurable salt-round count, and `crypto.randomUUID()` for new user IDs.
    Keep `SQLUserRepositoryAdapter` dependent on `ISQLDatabaseClient`, map persisted rows to `User`,
    and translate PostgreSQL error code `23505` into `UsernameTakenError`.
  - Keep registration and login public, wrap their command services with logging only, and preserve
    existing `createApp` call sites. Do not change migrations or other business endpoints.
  - Use PostgreSQL 16 for end-to-end integration tests. Generate a unique username per test and
    delete only those exact rows in `afterEach`; verify that cleanup leaves no matching rows.
  - Keep integration specs limited to AAA scenario calls. `PostgresIntegrationBuilder` owns
    dotenv/config loading, PostgreSQL connection/version verification, initial migrations,
    Supertest requests, SQL assertions and connection cleanup. `CredentialsMother` owns valid
    credentials and unique usernames; `HealthCheckBuilder` owns the missing-route request and
    assertions. Preserve the existing ErrorHandler and JWT middleware specs.
- **AI-assisted issues and corrections during review:**
  1. The initial pre-edit file plan omitted `SQLUserRepositoryAdapter`. The user identified the
     omission before implementation; the adapter and its unit tests were added to the approved
     scope, including the `23505` translation.
  2. The first architecture-guard edit placed the BCrypt import scan inside the import-boundary
     loop, so it could fail to inspect files without a relative import. Review caught this before
     commit; the scan was moved to its own pass across Domain, Application and Adapters, and the
     standalone guard passed afterward.
  3. During the integration-test refactor, `npm run typecheck` reported that `unknown` could not be
     passed to Supertest's `send()` method in `PostgresIntegrationBuilder`. The request-body
     parameters were narrowed to `object`; the final typecheck passed.
  4. Review also rejected `SQLUserRepositoryAdapter.save()` returning the original entity when
     `INSERT ... RETURNING` produced no row. The adapter now raises an explicit error instead of
     returning a success-shaped fallback, with a focused unit test.
- **Outcome:** Added the Auth domain model and application use cases, SQL adapter and BCrypt
  implementation, DTOs/controller/mapper, public routes, JWT-backed registration/login composition,
  and unit/integration coverage. Then moved PostgreSQL setup, health/auth HTTP requests, SQL checks,
  JWT assertions and scoped cleanup behind test Builders. No production source or OpenAPI changes
  were part of the later test-only refactor.
- **Verification:**
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `node scripts/check-clean-architecture.mjs` passed.
  - `npm run build` passed after the Auth implementation.
  - `npm test` passed: 9 test files and 33 tests.
  - `npm run test:coverage` passed: 9 test files and 33 tests; statements 52.81%, branches 48.54%,
    functions 54.66% and lines 54.01%.
  - `npm run test:integration` passed: 5 test files and 26 tests against a real local PostgreSQL 16
    service. The integration setup verified the server major version, and `afterEach` verified
    username-scoped cleanup.
  - All six commit subjects passed Commitlint. `git diff --check` passed. `docs/openapi.yaml` and
    the existing ErrorHandler/JWT middleware specs were not modified.
- **Limitations:** Verification used local PostgreSQL 16, not a deployed database. No GitHub Actions
  result is included in this entry; only the local checks above are evidenced here.
- **Lessons learned:** Stage atomic commits around the dependency order of the Clean Architecture
  layers, keep environment/database/HTTP details inside integration Builders, and treat cleanup as
  an assertion rather than an unverified teardown side effect.

### 9. Diagnose missing Render auto-deploy and configure CI Deploy Hook

- **Date / commit:** 2026-12-04. Proposed commit: `ci(deploy): trigger render deploy hook after ci checks pass`.
- **Task:** Diagnose why merging a Pull Request into `main` on `Brillem/hexablock-suite-backend` did not trigger an automatic deployment in Render, evaluate native GitHub App permissions vs. a CI-driven Render Deploy Hook, and define the GitHub Actions job, branch name and Conventional Commits to automate deployments after CI checks pass.
- **Tool:** Google Gemini.
- **Prompt (faithful English paraphrase):** "My PR was approved and merged into `main`, but Render did not deploy this merge (screenshot attached). What should Brillem check regarding the GitHub webhook and how should it be added? We decided to go with Option B (Render Deploy Hook triggered from GitHub Actions): tell me how to name the branch and commit, and draft the corresponding `AI_USAGE.md` entry."
- **Result:** Identified from the Render deploy log that all prior deployments were triggered manually by configuration updates rather than GitHub push events, pointing to either `Auto-Deploy` settings or missing GitHub App/webhook permissions on the `Brillem` repository. Presented two alternatives (native Render GitHub App vs. `RENDER_DEPLOY_HOOK_URL` secret invoked from `.github/workflows/ci.yml`), explained why a generic GitHub repository webhook would trigger unwanted deploys on feature branches, and provided the guarded `deploy-render` job, branch/commit naming and `AI_USAGE.md` entry.
- **Team decisions and modifications:** The team selected Option B (GitHub Actions `deploy-render` job using the `RENDER_DEPLOY_HOOK_URL` repository secret) to avoid modifying repository admin permissions or installing third-party GitHub Apps on `Brillem`'s account while ensuring deployments only run on `refs/heads/main` after CI passes. _[Update this line with any manual adjustment made to the `needs:` list in `.github/workflows/ci.yml` or the final Commitlint-validated commit messages before committing.]_
- **Verification and lessons learned / limitations:** Gemini had no direct access to the GitHub repository settings, `.github/workflows/ci.yml` job IDs or Render dashboard; therefore, the team must manually verify the exact `needs:` job names in `ci.yml`, configure `RENDER_DEPLOY_HOOK_URL` in GitHub Secrets without committing credentials, validate commit messages with `npx commitlint`, and confirm the first automated deploy and `/health` smoke test after merging to `main`.

### 10. Implement Fit and Sort level endpoints

- **Date / branch:** 2026-12-04 — `feat/levels-endpoints`.
- **Task:** Implement the complete Fit and Sort level-management vertical slice for PR #4:
  public level listing and retrieval, admin-only level creation/replacement, domain validation,
  SQL persistence and isolated unit/PostgreSQL integration tests. Keep `docs/openapi.yaml`,
  `migrations/001_initial_schema.sql` and prior `AI_USAGE.md` entries unchanged.
- **Tool and model:** GitHub Copilot SDK in VS Code. The exact underlying model identifier was not
  exposed in the available session metadata.
- **Prompt (faithful English paraphrase):** Read the repository agreements, orchestrator guide,
  AI usage history, OpenAPI contract and Levels classes in the backend class diagram. Before editing,
  report the active branch, endpoint contract, file plan and test isolation design; after approval,
  implement Levels on `feat/levels-endpoints` in four Clean Architecture layers. The user clarified
  center-relative axial geometry, the exact six lowercase Flutter color tokens, deterministic
  `updatedAt`, strict `updatedSince`, the validation boundaries and Builder-only test doubles.
  Do not alter the OpenAPI contract, initial migration or AI log during implementation, and do not
  commit or push until explicitly authorized. After review and approval, create the specified atomic
  commits, record the work, push the branch and open a PR against `main`.
- **Team decisions and revisions:**
  - `RadiusBoardShape.getCells()` computes axial distance from its configured `center` with
    `max(abs(dq), abs(dr), abs(dq + dr)) <= radius`; radius 2 yields 19 cells. Sort validation
    checks initial stack membership against those generated cells.
  - The `Color` type is restricted to the Flutter catalog `red`, `blue`, `green`, `yellow`,
    `purple` and `orange`; uppercase, hexadecimal and other strings are rejected with
    `ValidationError`.
  - `FitLevelValidator` and `SortLevelValidator` implement `ILevelValidator<TConfig>` as
    game-specific strategies. `ILevelRepository` extends `ILevelExistencePort` and remains
    independent of SQL infrastructure under ISP.
  - `SQLLevelRepositoryAdapter` is in Adapters, implements `ILevelRepository` over
    `ISQLDatabaseClient` without importing `pg`, stores board/config as JSONB, upserts on
    `(game_id, level_id)`, updates `updated_at`, and filters with the strict predicate
    `updated_at > $2`.
  - `PutLevelUseCase` checks `exists()` before saving to select creation vs replacement, and accepts
    an injectable clock. Transport `schemaVersion: 1` stays in the Layer 3 DTOs/Mapper, not Domain.
    The PUT command is wrapped with authorization restricted to `['admin']`.
  - `tests/integration/levels.test.ts` depends only on `PostgresIntegrationBuilder`; that Builder
    uses `LevelMother` for payloads, owns HTTP/JWT/database operations, and deletes and verifies
    only level IDs inserted by each test. Unit specs call their Builders and do not access their
    private doubles.
  - No package manifest or test-runner configuration was changed. The integration suite was run
    sequentially with explicit CLI worker and timeout options after the default parallel run
    exceeded setup/test timeouts in this local environment.
- **AI-assisted output corrected during validation:**
  1. The initial board-shape test expected nine cells for radius 1 under an axial metric; the
     failing unit test exposed that its expected coordinates were wrong. The expectation was
     corrected to the seven valid cells.
  2. A repository test Builder initially destructured `getKey()` from `StoredLevel`, losing its
     instance receiver. Unit tests caught the resulting `this` error; the assertion now invokes
     `getKey()` on each level instance.
  3. The invalid-path-level-ID integration expectation initially differed from the route's actual
     positive-integer validation message. The route now returns the specified positive-integer
     message consistently, and the complete PostgreSQL integration suite passes.
- **Outcome:** Added the four-layer levels API for `GET /levels/:gameId`,
  `GET /levels/:gameId/:levelId` and `PUT /levels/:gameId/:levelId`, polymorphic Fit/Sort
  validation, admin authorization, JSONB SQL upsert and three-level test support. The OpenAPI
  contract and initial migration were not changed.
- **Commits (each message was validated with `npx commitlint` and executed on this branch):**
  1. `feat(levels): add board shapes, color catalog, validators and level use cases`
  2. `feat(levels): add sql level repository, mapper, routes and admin aop wiring`
  3. `test(levels): add unit tests and decoupled postgresql integration tests`
  4. `docs(docs): record levels endpoints implementation in AI_USAGE.md`
  No runner-configuration commit was needed because no runner configuration was changed.
- **Verification:**
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `node scripts/check-clean-architecture.mjs` passed.
  - `npm run build` passed.
  - `npm test` passed: 14 files and 80 tests.
  - `npm run test:coverage` passed: 14 files and 80 tests; statements 47.70%, branches 42.09%,
    functions 52.76% and lines 47.37%.
  - `npm run test:integration -- --maxWorkers=1 --hookTimeout=60000 --testTimeout=30000` passed:
    6 files and 42 tests against local PostgreSQL 16. `PostgresIntegrationBuilder.cleanupLevels()`
    verified after each test that only tracked level IDs were removed and no such rows remained.
  - `git diff --check` passed. The protected OpenAPI and migration files were unchanged.
- **Limitations:** The exact underlying model identifier was not available in session metadata.
  Integration verification used the local PostgreSQL 16 Compose service; no deployed database was
  tested. The initial default parallel integration run exceeded local hook/test timeouts; the
  successful rerun used one worker and increased CLI timeouts without changing runner configuration.
- **Lessons learned:** Test the axial distance formula against non-origin centers, keep request-shape
  validation in the transport boundary and game rules in validator strategies, and assert scoped
  database cleanup as part of the integration Builder rather than using broad table cleanup.

### 11. Implement the player progress endpoint vertical slice

- **Date / branch / PR:** 2026-12-05 — `feat/progress-endpoints` — PR #5.
- **Task:** Implement the complete four-layer player progress vertical slice for PR #5:
  `GET /progress`, `GET /progress/{gameId}` and `POST /progress/{gameId}/entries`, with domain
  records, application use cases and ports, SQL persistence and HTTP routing aligned exactly with
  `docs/openapi.yaml`. Preserve API documentation and migration unchanged and keep the initial
  migration and AI usage log outside implementation edits.
- **Tool and model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`).
- **Prompt (faithful English paraphrase):** Read `AGENTS.md`, `docs/ORCHESTRATOR.md`, `AI_USAGE.md`,
  `docs/openapi.yaml`, migration `migrations/001_initial_schema.sql` and the Progress diagram.
  Before editing, report the active branch, exact endpoint contract, schema columns and exact file
  plan, then wait for approval. Implement the complete four-layer player progress vertical slice
  under the exact OpenAPI contract. Do not edit OpenAPI, migration or the AI usage log during
  implementation, and do not commit or push until later approval.
- **Team decisions and revisions:** The user approved the implementation with these clarifications:
  invalid `gameId` values on `GET /progress/{gameId}` return 400; sync validation validates entry
  types first, before level existence, and returns 422 for entry-type validation failures before
  404 for missing levels; a failed sync performs no save or merge and uses an injectable clock.
  SQL returns rows ordered by `level_id ASC`; timestamps are compared strictly with `CASE WHEN`,
  and null scores skip insertion. Identity comes exclusively from the JWT principal, and all three
  progress use cases log and authorize roles `['player','admin']`. Integration coverage uses a
  separate dedicated `ProgressIntegrationBuilder` and `afterEach` selectively cleans only tracked
  users, levels, `score_progress` and `level_progress` rows.
  - The Domain and Application design uses the generic abstract `ProgressRecord<TEntry>` and
    encapsulated Score, Fit and Sort records, with defensive date copies and improvement-only merge.
  - `ILevelExistencePort` remains a segregated application port. Sync validates all entry types
    first and all levels second, so no partial save or merge occurs on failure.
  - SQL persistence upserts preserve `achievedAt` on equal or worse achievements by comparing
    timestamps with strict `CASE WHEN` expressions and processes levels in deterministic
    `level_id ASC` order.
  - Route input validation matches OpenAPI and explicitly maps a requested invalid `gameId` to 400.
  - All three services use the existing AOP logging and authorization structure for player/admin
    access. Separate Testing API support, an injectable clock and selective integration cleanup
    preserve isolated three-level tests.
- **AI output corrected during review:** The first implementation returned for review used a union
  alias instead of the required abstract generic `ProgressRecord<TEntry>`, placed merge/sync behavior
  in SQL rather than `SyncProgressUseCase`, and omitted authorization decorators from the GET use
  cases. The coordinator caught these mismatches against the explicitly approved requirements; the
  implementation was corrected to the generic abstract record, use-case-owned sync and merge behavior,
  and authorization on every progress use case. The coordinator then made a small repository save
  return-shape adjustment to match the Progress diagram. No additional implementation errors are
  recorded beyond these evidenced mismatches.
- **Outcome:** Implemented `GET /progress`, `GET /progress/{gameId}` and
  `POST /progress/{gameId}/entries`, including dedicated Builders and three-level tests. The
  implementation did not change `docs/openapi.yaml`, `migrations/001_initial_schema.sql` or prior
  `AI_USAGE.md` content, and no implementation-stage commit or push was performed.
- **Final commit subjects:** The four commit subjects below were validated with `npx commitlint`
  and executed in this order on `feat/progress-endpoints`:
  1. `feat(progress): add progress domain records and use cases`
  2. `feat(progress): add sql progress repository, mapper, routes and aop wiring`
  3. `test(progress): add unit tests and isolated postgresql integration tests`
  4. `docs(docs): record progress endpoints implementation in AI_USAGE.md`
- **Verification:**
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `node scripts/check-clean-architecture.mjs` passed.
  - `npm run build` passed.
  - `npm test` passed with 18 test files and 104 tests.
  - `npm run test:coverage` passed with 18 test files and 104 tests: Lines 49.13%, Statements
    49.22%, Branches 42.93%, Functions 54.91%. Statement coverage is the 49.22% value; this must not
    be reported as line coverage.
  - `npm run test:integration` passed with 7 test files and 57 tests against the local PostgreSQL 16
    Compose container with `DATABASE_URL` supplied locally.
  - `git diff --check` passed.
- **Limitations:** Integration verification was limited to the local PostgreSQL 16 Compose container;
  no deployed database was tested. GitHub Actions results and CI status are unavailable before PR
  creation, and PR #5 has not yet been created.
- **Lessons learned:** Preserve the approved abstract/generic Domain shape, keep merge and sync
  policy in Application orchestration, authorize each use case with a JWT-derived principal, and
  keep SQL responsible for deterministic ordered persistence. Encapsulate HTTP/database setup in a
  dedicated integration Builder and verify selective cleanup rather than relying on broad table
  teardown.

### Entry #12 — Prevent shared PostgreSQL integration test races

- **Date / branch / PR:** `2026-12-05` — `feat/progress-endpoints` — PR #8.
- **Task:** Diagnose and fix the `automated-tests` failure where the existing level-list
  integration test received HTTP 500 while the new progress integration suite ran against the
  same PostgreSQL database.
- **Tool and model:** GitHub Copilot SDK in VS Code; the exact model was not exposed in the
  available session metadata.
- **Prompt (faithful English paraphrase):** Investigate the failed automated test on PR #8, identify
  its cause, and fix and verify it. After the fix, commit the code and its AI usage record, then
  update the existing pull request.
- **Team decisions and revisions:** Keep the correction in the integration test runner rather than
  changing production behavior. Run integration test files serially because they share mutable
  PostgreSQL tables; the progress builder creates level rows while the levels suite lists levels.
- **AI execution error and correction:** The first local integration command omitted `DATABASE_URL`
  and stopped in setup for database-backed suites. The explicit setup error exposed the missing
  environment configuration; the suite was rerun with the local PostgreSQL 16 URL.
- **Outcome:** Updated `package.json` so `test:integration` invokes Vitest with
  `--no-file-parallelism`, preventing cross-file races against the shared test database.
- **Final commit subjects:**
  1. `fix(tests): serialize shared-database integration suites`
  2. `docs(ai): record integration test race fix`
- **Verification:**
  - Both commit subjects passed `npx commitlint`.
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `npm run build` passed.
  - `npm run check:architecture` passed.
  - `npm run test:integration` passed twice with the local PostgreSQL 16 URL: 7 test files and
    57 tests per run. The second run emitted Vitest worker-termination timeout warnings during
    shutdown, but all tests passed and the command exited with code 0.
- **Limitations:** The validation used the local PostgreSQL 16 database. GitHub Actions results for
  the updated pull request head were not available when this entry was written.
- **Lessons learned:** Integration suites that share mutable database tables are not independent
  across Vitest files. Serializing file execution is safer than relying on timing or fixtures to
  isolate global reads and writes.

### Entry #13 — Implement the paginated leaderboard endpoint

- **Date / branch / PR:** `2026-12-06` — `feat/leaderboard-endpoint` — PR target: `main`.
- **Task:** Implement the complete four-layer `GET /leaderboard/{gameId}` vertical slice under the
  existing OpenAPI contract, with variant-specific ranking, authenticated access, SQL pagination
  and isolated unit and PostgreSQL integration tests. Keep OpenAPI, the initial migration and the
  class diagram unchanged.
- **Tool and model:** GitHub Copilot SDK in VS Code (`gpt-6-luna`, as reported by local session usage
  metadata).
- **Prompt (faithful English paraphrase):** Read the repository agreements, orchestrator guide,
  AI usage log, OpenAPI contract, initial migration and Leaderboard class diagram. Before editing,
  report the branch, exact HTTP contract, diagram classes and proposed files, then wait for approval.
  After approval, implement the leaderboard endpoint in the four Clean Architecture layers, use
  Strategy/OCP ranking policies, validate authentication and query parameters, and add three-level
  unit and PostgreSQL 16 integration tests. Do not edit the OpenAPI contract, migration or diagram,
  add caching AOP, or commit/push before explicit approval. The user later approved the atomic
  commits, AI usage entry, push and pull request to `main`.
- **Team decisions and revisions:**
  - Keep `HighScoreRankingPolicy`, `StarsRankingPolicy` and `FewestMovesRankingPolicy` behind
    `IRankingPolicy` (Strategy/OCP), ordered by the applicable metric and then `achievedAt ASC`.
    When those values tie, order usernames lexicographically with PostgreSQL `COLLATE "C"` and the
    matching domain comparison for deterministic pagination.
  - Extend `ILeaderboardRepository` for SQL `limit`/`offset` pagination and the global matching
    `total`; assign page item ranks as `offset + index + 1`.
  - Reuse `ILevelExistencePort` (ISP) to check Fit and Sort levels and return `LEVEL_NOT_FOUND`
    when the requested level does not exist.
  - Keep only `LoggingCommandServiceDecorator` and
    `AuthorizationCommandServiceDecorator(['player', 'admin'])` around the use case, matching the
    diagram 1:1; no caching AOP was added.
  - Serialize only the metric for the requested game in `LeaderboardMapper`. Keep
    `LeaderboardIntegrationBuilder` independent, with selective, count-verified cleanup for
    `score_progress`, `level_progress`, `levels` and `users`.
- **AI output corrected during review:** The first mapper copied any defined metric fields rather
  than selecting the one for the page's game. The initial integration isolation test also produced
  an empty page by applying an offset to a level that had a record, so it did not demonstrate a
  valid level with no progress. Review caught both gaps; the mapper now selects by `gameId`, and
  integration coverage asserts the exact metric-only item shape and a true empty ranking with
  `total: 0`.
- **Outcome:** Implemented the endpoint and tests across the four layers without changing
  `docs/openapi.yaml`, `migrations/001_initial_schema.sql` or
  `docs/backend_class_diagram.drawio`.
- **Final commit subjects:**
  1. `feat(leaderboard): add ranking policies, domain models and leaderboard use case`
  2. `feat(leaderboard): add sql leaderboard repository, mapper, routes and aop wiring`
  3. `test(leaderboard): add unit tests and isolated postgresql integration tests`
  4. `docs(docs): record leaderboard endpoint implementation in AI_USAGE.md`
- **Verification:**
  - All four commit subjects passed `npx commitlint`.
  - `npm run typecheck` passed.
  - `npm run lint` passed.
  - `node scripts/check-clean-architecture.mjs` passed.
  - `npm run build` passed.
  - `npm test` passed with 21 test files and 120 tests.
  - `npm run test:coverage` passed with 21 test files and 120 tests: Lines 48.98%, Statements
    49.19%, Branches 43.78%, Functions 54.94%.
  - `npm run test:integration` passed with 8 test files and 65 tests against the local PostgreSQL
    16 Compose service. Selective `afterEach` cleanup was verified by the integration tests.
  - `git diff --check` passed.
- **Limitations:** Integration verification used the local PostgreSQL 16 Compose service; no
  deployed database was tested. GitHub Actions status is checked after the pull request is created.
- **Lessons learned:** Keep SQL pagination ordering and the domain comparator consistent, include
  the global count independently of page size, and test both an offset-empty page and a genuinely
  empty ranking. Verify deterministic cleanup as part of the dedicated integration Builder.

### Entry #14 — Enhance AOP structured logging and payload sanitization

- **Date / branch / PR:** `2026-12-09` — `feat/aop-structured-logging` — PR target: `main` (not yet created).
- **Task:** Enrich the cross-cutting observability aspect (`ILoggerPort`, `LoggingCommandServiceDecorator`,
  `ConsoleLogger` and `src/main.ts` composition) so command execution logs are structured, correlated,
  sanitized and latency-aware while preserving strict four-layer Clean Architecture, SOLID principles,
  `ICommandService`, `docs/openapi.yaml` and the existing class diagram.
- **Tool and model:** Google Antigravity (Gemini).
- **Prompt (faithful English paraphrase):** Read `AGENTS.md`, `docs/ORCHESTRATOR.md`, `AI_USAGE.md`,
  `ILoggerPort.ts`, `LoggingCommandServiceDecorator.ts`, `ConsoleLogger.ts` and `src/main.ts`. Before
  editing, report what the current decorator logs, the gaps found, the files to modify and sample console
  outputs for a successful `SyncProgress` execution and a `Login` domain error, then wait for approval.
  After approval, create branch `feat/aop-structured-logging` from `main` and implement the approved
  logging enhancement: keep Layer 2 pure without `node:crypto` or external imports; add `warn` to
  `ILoggerPort`; enrich `LoggingCommandServiceDecorator` with `commandName`, pure/injectable
  `executionId`, injectable clock (default `() => performance.now()`), `slowThresholdMs` (default `500`),
  recursive `[REDACTED]` sanitization, string truncation (> 200 chars), large-array summarization (> 5
  items), and `DomainError` (`warn`, no stack) vs. unexpected error (`error`, with stack) differentiation;
  format safe JSON logs in `ConsoleLogger` to `console.info`/`warn`/`error`; wire consistent `commandName`
  values in `src/main.ts`; update existing test builders and add deterministic AAA unit tests with
  `private readonly` doubles. Leave `eslint.config.js`, `docs/openapi.yaml` and `ICommandService`
  unchanged, document the accepted work in `AI_USAGE.md` and propose Conventional Commit messages without
  committing or pushing yet.
- **Team decisions and revisions:**
  - Keep `LoggingCommandServiceDecorator` 100% generic in Layer 2 without type guards or extracting
    `role`/`userId` from `authContext`, and without importing `node:crypto` or other Node/external modules.
  - Recursively redact sensitive keys (case-insensitive) as `"[REDACTED]"` in both input and output,
    truncate strings exceeding 200 characters and summarize arrays exceeding 5 items as `{ count, sample }`
    to avoid flooding production logs.
  - Log `DomainError` rejections with `logger.warn` (`errorCode`, `errorMessage`, no stack trace) and
    unexpected errors with `logger.error` (`errorName`, `errorMessage`, `stack`), always rethrowing the
    original error unaltered.
  - Format structured JSON entries (`timestamp` ISO-8601, `level`, `message`, safely normalized `meta`)
    in `ConsoleLogger` across `console.info`, `console.warn` and `console.error`, handling circular
    references and `Error` instances safely.
  - Unify `src/main.ts` on a single `ConsoleLogger` instance and assign consistent `commandName` labels
    across all 10 wrapped command services.
  - Keep all test doubles `private readonly` inside `LoggingCommandServiceBuilder` and inject a
    deterministic clock instead of real timers.
  - Leave `eslint.config.js` untouched rather than adding ignore patterns for local untracked
    `.github/modernize/` hook files outside the repository.
- **AI output corrected during review:** None evidenced during this task; the pre-edit gap analysis and
  implementation plan were approved directly with explicit branch naming (`feat/aop-structured-logging`),
  pure Layer 2 constraints and deterministic clock requirements confirmed before coding.
- **Outcome:** Updated `src/application/ports/ILoggerPort.ts`,
  `src/application/aspects/LoggingCommandServiceDecorator.ts`,
  `src/infrastructure/drivers/ConsoleLogger.ts`, `src/main.ts`,
  `tests/support/builders/LoggingCommandServiceBuilder.ts`,
  `tests/unit/aspects/LoggingCommandServiceDecorator.spec.ts` and the five existing Builders implementing
  `ILoggerPort` or instantiating `LoggingCommandServiceDecorator` (`ErrorHandlerMiddlewareBuilder`,
  `JwtAuthMiddlewareBuilder`, `LeaderboardIntegrationBuilder`, `PostgresIntegrationBuilder`,
  `ProgressIntegrationBuilder`). Left `docs/openapi.yaml`, `ICommandService`, `eslint.config.js` and all
  previous `AI_USAGE.md` entries unchanged.
- **Final commit subjects:** (validated with `npx commitlint`)
  1. `feat(api): add structured AOP command logging and payload sanitization`
  2. `docs(ai): record AOP structured logging enhancement in AI_USAGE.md`
- **Verification:**
  - `npm run typecheck` passed.
  - `npx eslint src tests scripts` passed with 0 errors and 0 warnings (`npm run lint` failed locally
    only on 18 errors inside the untracked local file
    `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, which is not part of the
    repository).
  - `node scripts/check-clean-architecture.mjs` passed.
  - `npm run build` passed.
  - `npm test` passed with 21 test files and 124 tests (including all 6 new unit tests in
    `tests/unit/aspects/LoggingCommandServiceDecorator.spec.ts`).
  - `git status --short --untracked-files=all` confirmed only the planned repository files are modified
    and `.github/modernize/` is excluded from Git; `git diff --check` passed.
- **Limitations:** Docker Desktop (`dockerDesktopLinuxEngine`) was not running in the local environment,
  so `npm run test:integration` could not be executed locally against PostgreSQL 16. All three updated
  integration Builders passed TypeScript typecheck and ESLint, and the full PostgreSQL integration suite
  will be validated in GitHub Actions CI when the pull request is opened.
- **Lessons learned:** Injecting optional pure clock and execution-ID providers into an Application-layer
  decorator keeps Layer 2 independent of Node/runtime modules while keeping latency-threshold and
  correlation tests fully deterministic. Checking `.commitlintrc.cjs` scopes before committing prevents
  hook and CI rejections.

### Entry #15 — Implement idempotent level seeder CLI and tests

- **Date / branch / PR:** `2026-12-09` — `chore/deploy-render-neon-seed` — PR target: `main` (not yet created; commits proposed and pending explicit user approval).
- **Task:** Implement an idempotent Layer 4 level seeder (`npm run db:seed` and `npm run db:seed:dev`)
  that batch-loads JSON level definitions from `seeds/levels/` (or an optional CLI directory argument)
  by reusing the existing domain and application pipeline (`LevelMapper`, `PutLevelUseCase`,
  `FitLevelValidator`, `SortLevelValidator`, `AuthorizationCommandServiceDecorator` and
  `SQLLevelRepositoryAdapter`), align `seeds/levels/sort/9.json` and `10.json` with the active OpenAPI
  and domain rules, and add three-layer unit and PostgreSQL 16 integration tests.
- **Tool and model:** Google Antigravity (`Gemini`).
- **Prompt (faithful English paraphrase):** Read `AGENTS.md`, `docs/ORCHESTRATOR.md`, `AI_USAGE.md` and
  `docs/openapi.yaml`. Before creating or editing files, report the active branch, whether JSON files
  exist in `seeds/levels/` and match `LevelRequestDto` / `docs/openapi.yaml`, the exact list of files to
  create or modify, and how `seed.test.ts` will avoid touching or deleting unrelated levels. After
  reviewing the pre-edit report, approve the plan with three decisions: ignore `index.json` explicitly in
  `FsLevelFileSource.ts` with test coverage; fix `seeds/levels/sort/9.json` and `10.json` to `radius: 2`
  boards while relocating out-of-bounds `initialStacks` to valid free cells; and keep `docs/openapi.yaml`,
  `SortLevelValidator.ts` and `migrations/001_initial_schema.sql` untouched. Implement under
  `.codex/agents/implementer.toml`, run static, build, unit and coverage checks, then start Docker
  PostgreSQL 16 (`docker compose up -d`), run `npm run db:migrate:dev`, run `npm run test:integration`,
  and run `npm run db:seed:dev` twice consecutively to verify idempotency. Once accepted, update the
  `## Tools` table, validate atomic commit messages against `npx commitlint`, record this entry under
  `.codex/agents/ai_usage_reviewer.toml`, and wait for explicit approval before committing or pushing.
- **Team decisions and revisions:**
  - Keep `LevelSeeder` decoupled in Layer 4 (`src/infrastructure/database/LevelSeeder.ts`) via DIP:
    inject `ILevelFileSource` and `ICommandService<PutLevelCommand<unknown>, PutLevelResult<unknown>>`,
    delegate mapping and validation to `LevelMapper.toPutCommand` + `PutLevelUseCase` wrapped with
    `AuthorizationCommandServiceDecorator(['admin'])` using a system `AuthPrincipal`
    (`{ userId: 'system-seeder', role: 'admin' }`), and wrap any failure with the exact failing file path.
  - Place `FsLevelFileSource` in `src/infrastructure/database/FsLevelFileSource.ts` so `seed.ts` remains
    a pure Humble Object CLI entrypoint (excluded in `vitest.config.ts`) while `SeedIntegrationBuilder`
    exercises real recursive filesystem reads without running the top-level CLI entrypoint.
  - Explicitly ignore `index.json` in `FsLevelFileSource` so catalog index files in `seeds/levels/` do
    not break recursive level loading, and verify that behavior in `tests/integration/seed.test.ts`.
  - Align `seeds/levels/sort/9.json` and `seeds/levels/sort/10.json` with the active Hexa Sort contract
    (`board: { shape: 'radius', center: { q: 0, r: 0 }, radius: 2 }`), keeping `sort/9.json`'s three
    already-valid `initialStacks` intact and relocating five out-of-radius stacks in `sort/10.json`
    (`(-3,3)`, `(3,-3)`, `(0,-3)`, `(0,3)`, `(2,1)`) to free valid cells within radius 2 (`(-2,2)`,
    `(2,-2)`, `(0,-2)`, `(0,2)`, `(2,0)`). Keep `docs/openapi.yaml`, `SortLevelValidator.ts` and
    `migrations/001_initial_schema.sql` untouched.
  - Follow the three-layer test architecture: 100% in-memory AAA unit tests
    (`tests/unit/database/LevelSeeder.spec.ts` + `LevelSeederBuilder` with `private readonly` doubles +
    `FakeLevelFileSource` + `LevelMother`), and PostgreSQL 16 integration tests
    (`tests/integration/seed.test.ts` + dedicated `SeedIntegrationBuilder` using isolated temporary
    directories, `LevelMother.uniqueLevelId()` IDs and count-verified selective
    `DELETE FROM levels WHERE (game_id, level_id) IN (...)` cleanup in `afterEach`, never `TRUNCATE`).
  - Use the allowed `.commitlintrc.cjs` scope `levels` (instead of unlisted `seeds`) for the seed level
    definitions commit.
- **AI output corrected during review / validation:**
  1. In the first implementation of `tests/support/builders/LevelSeederBuilder.ts`,
     `InMemoryLevelRepository` typed its internal map as `Map<string, StoredLevel>` (defaulting to
     `StoredLevel<FitLevelConfig | SortLevelConfig>`), causing `TS2345` inside generic
     `save<TConfig>(level: StoredLevel<TConfig>)`. *How it was caught:* `npm run typecheck`. *How it was
     corrected:* Widened the internal map to `Map<string, StoredLevel<unknown>>` and narrowed on read
     methods; the subsequent `npm run typecheck` passed with zero errors.
- **Outcome:** Added `src/infrastructure/database/LevelSeeder.ts`,
  `src/infrastructure/database/FsLevelFileSource.ts`, `src/infrastructure/database/seed.ts`,
  `tests/support/fakes/FakeLevelFileSource.ts`, `tests/support/builders/LevelSeederBuilder.ts`,
  `tests/unit/database/LevelSeeder.spec.ts`, `tests/support/builders/SeedIntegrationBuilder.ts` and
  `tests/integration/seed.test.ts`; updated `package.json` (`db:seed`, `db:seed:dev`) and
  `vitest.config.ts` (excluding `src/infrastructure/database/seed.ts`); and corrected
  `seeds/levels/sort/9.json` and `seeds/levels/sort/10.json` to `radius: 2`. Left `docs/openapi.yaml`,
  `SortLevelValidator.ts`, `migrations/001_initial_schema.sql` and all previous `AI_USAGE.md` entries
  unchanged.
- **Proposed commit subjects (validated with `npx commitlint`, not yet committed):**
  1. `chore(levels): add initial fit and sort seed level definitions`
  2. `feat(database): add idempotent level seeder cli`
  3. `test(database): add unit and integration tests for level seeder`
  4. `docs(ai): record level seeder implementation in AI_USAGE.md`
- **Verification:**
  - `npm run typecheck` passed (exit 0).
  - `npx eslint src tests scripts` passed with 0 errors and 0 warnings (`npm run lint` failed locally only
    on 18 errors in the untracked local file
    `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, outside the repository).
  - `node scripts/check-clean-architecture.mjs` passed (exit 0).
  - `npm run build` passed (exit 0).
  - `npm test` passed: 22 test files and 129 tests (including 5 new unit tests in
    `tests/unit/database/LevelSeeder.spec.ts`).
  - `npm run test:coverage` passed: 22 test files and 129 tests; All files: 50.72% Statements, 45.7%
    Branches, 56.25% Functions, 50.84% Lines (`LevelSeeder.ts`: 81.57% Statements, 100% Functions;
    `seed.ts` excluded).
  - `docker compose up -d` and `docker compose ps` confirmed `hexablock-suite-backend-postgres-1`
    (`postgres:16-alpine`) running and `healthy` on port `5432`.
  - `npm run db:migrate:dev` passed (`Database migrations completed.`).
  - `npm run test:integration` passed against real PostgreSQL 16: 9 test files and 67 tests (including 2
    new tests in `tests/integration/seed.test.ts` verifying `fit`/`sort` idempotency, `index.json`
    omission and selective `afterEach` cleanup).
  - `npm run db:seed:dev` executed twice consecutively against real PostgreSQL 16:
    - Run 1: `created=25, updated=0`.
    - Run 2: `created=0, updated=25` (100% idempotent).
    - Direct PostgreSQL verification (`SELECT game_id, COUNT(*)::int AS total FROM levels GROUP BY
      game_id ORDER BY game_id;`) confirmed `fit: 15` and `sort: 10` (25 levels total, `index.json`
      ignored).
  - All four proposed commit subjects passed `npx commitlint` with exit code 0.
  - `git diff --check` passed.
- **Limitations:** Verification ran against the local PostgreSQL 16 Docker Compose service; deployed
  Neon/Render databases were not seeded during this task, and commits/push await explicit user approval.
- **Lessons learned:** Validating existing seed JSON files against domain validators before coding
  immediately caught `index.json` and the two non-conforming Sort level boards (`sort/9.json` and
  `sort/10.json`). Keeping `FsLevelFileSource` separate from the top-level CLI entrypoint (`seed.ts`)
  preserves the Humble Object pattern while enabling clean filesystem integration testing.

### Entry #16 — Implement configurable CORS middleware in Layer 4

- **Date / branch / PR:** `2026-12-09` — `chore/deploy-render-neon-seed` — PR target: `main` (not yet created; CORS commits proposed and pending explicit user approval).
- **Task:** Commit the four approved `db:seed` commits on `chore/deploy-render-neon-seed`, then add
  environment-configurable CORS support strictly in Layer 4 (`CORS_ORIGIN` in `EnvConfig` and
  `.env.example`, CORS middleware registered before routes and auth middleware in `app.ts` and wired
  from `main.ts`) together with Supertest HTTP integration tests, without touching Domain, Application
  or Adapters.
- **Tool and model:** Google Antigravity (`Gemini`).
- **Prompt (faithful English paraphrase):** Execute the four approved atomic `db:seed` commits on
  `chore/deploy-render-neon-seed` without `--no-verify`. Then, adopting `.codex/agents/implementer.toml`,
  implement configurable CORS in Layer 4: add `CORS_ORIGIN` (default `'*'`, supporting `'*'` or a
  comma-separated allowlist with `.trim()` and empty-entry filtering) to `EnvConfig` and `.env.example`;
  register CORS in `src/infrastructure/http/app.ts` (passed from `src/main.ts`) before routes and auth
  middleware, allowing `GET, POST, PUT, DELETE, OPTIONS` and `Content-Type, Authorization`; add Supertest
  integration tests in `tests/integration/cors.test.ts` (AAA, `should_..._when_...`) covering wildcard
  `'*'`, `204` preflight `OPTIONS` allowing `Authorization` and `Content-Type`, reflected origin when
  allowed and omitted header when disallowed; and run typecheck, ESLint, Clean Architecture guard, build,
  unit tests and PostgreSQL 16 integration tests. Once accepted, validate atomic commit messages with
  `npx commitlint`, append `Entry #16` under `.codex/agents/ai_usage_reviewer.toml`, and present the
  commit, push and PR plan for explicit approval.
- **Team decisions and revisions:**
  - Implement CORS with a zero-dependency Express middleware (`src/infrastructure/http/middleware/cors.ts`)
    registered first in `createApp` (before `express.json()`, routes and authentication middleware),
    keeping `createApp` backward-compatible via an optional `corsOrigin = '*'` parameter.
  - Extract the pure `parseCorsOrigin` helper and `CorsOriginConfig` type into
    `src/infrastructure/config/corsOrigin.ts` so `createCorsMiddleware` and `createApp` do not trigger
    top-level `environmentSchema.parse(process.env)` when imported in isolated tests without `.env`.
  - Support both `'*'` and comma-separated origin lists (trimming whitespace and discarding empty entries);
    when using an allowlist, append `Vary: Origin`, reflect matching `Origin` values in
    `Access-Control-Allow-Origin` and omit the header for non-matching origins. Respond `204` to `OPTIONS`
    preflight requests with `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS` and
    `Access-Control-Allow-Headers: Content-Type, Authorization` when the origin is allowed.
  - Follow the three-layer test architecture with `tests/support/builders/CorsIntegrationBuilder.ts` and
    `tests/integration/cors.test.ts` (4 AAA Supertest specs).
  - Clean the 25 manually seeded rows (`fit` 1–15 and `sort` 1–10) left in the local Docker PostgreSQL 16
    database from the prior manual `db:seed:dev` run so the pre-existing `tests/integration/levels.test.ts`
    ordered-list assertion (which expects only its 3 test-created Fit levels) could run cleanly.
  - Use the allowed `.commitlintrc.cjs` scope `api` (instead of unlisted `http`) for the CORS code and
    test commits.
- **AI output corrected during review / validation:** None evidenced during this task; the separation of
  `src/infrastructure/config/corsOrigin.ts` from `env.ts` was identified and applied proactively before
  running the test suite.
- **Outcome:** Added `src/infrastructure/config/corsOrigin.ts`,
  `src/infrastructure/http/middleware/cors.ts`, `tests/support/builders/CorsIntegrationBuilder.ts` and
  `tests/integration/cors.test.ts`; updated `src/infrastructure/config/env.ts`, `.env.example`,
  `src/infrastructure/http/app.ts` and `src/main.ts`. Left Domain, Application, Adapters,
  `docs/openapi.yaml`, `migrations/001_initial_schema.sql` and all previous `AI_USAGE.md` entries
  unchanged.
- **Proposed commit subjects (validated with `npx commitlint`, not yet committed):**
  1. `feat(api): add configurable cors middleware via CORS_ORIGIN`
  2. `test(api): add integration tests for cors middleware`
  3. `docs(ai): record cors middleware implementation in AI_USAGE.md`
- **Verification:**
  - `npm run typecheck` passed (exit 0).
  - `npx eslint src tests scripts` passed with 0 errors and 0 warnings.
  - `node scripts/check-clean-architecture.mjs` passed (exit 0).
  - `npm run build` passed (exit 0).
  - `npm test` passed: 22 test files and 129 unit tests.
  - `npm run test:integration` passed against real PostgreSQL 16 (after deleting the 25 manually seeded
    rows from the local Docker database): 10 test files and 71 integration tests (including 4 new tests
    in `tests/integration/cors.test.ts`).
  - All three proposed commit subjects passed `npx commitlint` with exit code 0.
  - `git diff --check` passed.
- **Limitations:** Integration verification ran against the local PostgreSQL 16 Docker Compose service
  and Supertest in-process Express apps; live Render/Neon deployment verification and GitHub Actions CI
  will run after push and PR creation.
- **Lessons learned:** Separating pure configuration parsers (`corsOrigin.ts`) from eager `process.env`
  parsing (`env.ts`) prevents test-time environment coupling when importing `createApp`. Running manual
  seeding against the same local PostgreSQL database used by integration tests can affect suites that
  assert exact global table contents (`levels.test.ts`), so cleaning manual seed rows before full
  integration runs keeps local verification consistent with clean CI databases.
