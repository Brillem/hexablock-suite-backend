# AI Usage

This document records how generative AI tools are used in this repository, as required by the course
guidelines (section 7). The team remains responsible for every line of code, whether or not it was
AI-assisted.

## Tools

| Tool | Model / version | Role in the workflow |
| ----- | ----- | ----- |
| Claude Code | Claude Opus 5.5 | API contract design and repository setup |
| Google Gemini | Gemini 3.1 Pro | Architectural mentoring, backend agent guidelines (`AGENTS.md`, `docs/ORCHESTRATOR.md`), Codex role profiles and Git workflow alignment |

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