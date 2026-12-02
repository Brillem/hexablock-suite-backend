# AI Usage

This document records how generative AI tools are used in this repository, as required by the course
guidelines (section 7). The team remains responsible for every line of code, whether or not it was
AI-assisted.

## Tools

| Tool | Model / version | Role in the workflow |
| ----- | ----- | ----- |
| Claude Code | Claude Opus 5.5 | API contract design and repository setup |
| Google Gemini | Gemini 3.1 Pro | Architectural mentoring, backend agent guidelines (`AGENTS.md`, `docs/ORCHESTRATOR.md`), Codex role profiles and Git workflow alignment |
| GitHub Copilot SDK in VS Code | gpt-6-luna | Backend scaffolding implementation, testing, validation and documentation |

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