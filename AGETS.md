# HexaSuite Backend working agreements

The team owns the design. Discuss the work with the user in Spanish. Write repository content in English, including specifications, agent instructions, code, test names, documentation, AI usage entries and commit messages. Keep existing source filenames exact when citing them. The scope of this repository is the HexaBlock Suite REST API (`hexablock-suite-backend`) built with Node.js and TypeScript.

When coordinating work or resuming a chat, follow the [orchestrator guide](docs/ORCHESTRATOR.md).

## Project references

Resolve all paths from the root of this repository (`hexablock-suite-backend`). Do not reference files outside the repository.

- **API contract (Single Source of Truth).** Use `docs/openapi.yaml` (OpenAPI 3.1) as the authoritative contract shared with `hexablock-suite-app`. Any endpoint, payload, status code or error schema change must be agreed upon with the team and reflected in `docs/openapi.yaml` before or alongside implementation.
- **Repository documentation and workflow.** Follow `README.md` for setup, branch workflow and Conventional Commits, and `.github/pull_request_template.md` for pull request checklists.
- **Requirements.** Consult the relevant section of `docs/references/Enunciado_ProyectoSemestral_HexaBlockSuite_v1.0_2026-10-23.html` as needed.
- **AI usage log.** Record accepted AI-assisted tasks in `AI_USAGE.md` in English using `docs/references/plantilla de IA.md` as structural reference, preserving existing entries and logging only evidenced AI errors.
- **Architectural constraints.**
  - **Clean Architecture & Dependency Rule:** Separate Domain, Application (Use Cases and Ports), Interface Adapters (Controllers, DTOs, Mappers, Repositories) and Frameworks/Infrastructure (HTTP server, ORM/DB, JWT, Swagger). Dependencies must always point inward; Domain and Application must not import Express/Fastify, ORM clients or HTTP libraries.
  - **SOLID & Variant Extensibility (OCP/DIP):** Progress, leaderboards and level definitions must remain parameterized by `gameId` using a polymorphic/generic schema. Adding a fifth game variant must not require new database tables, controllers or conditional branching by variant inside use cases.
  - **Generics & Patterns:** Use generic abstractions where they eliminate duplication (such as `IGenericRepository<T>`), Strategy/Abstract Factory when behavior varies by policy or variant, and SOLID decorators/proxies for cross-cutting concerns (logging, caching, error handling) without external AOP libraries.
  - **Security & Error Handling:** Protect authenticated routes with JWT, enforce consistent HTTP error responses matching `docs/openapi.yaml`, read secrets (`DATABASE_URL`, `JWT_SECRET`, `PORT`) exclusively from environment variables, and never include credentials in code or prompts.
- **Testing standards.**
  - **Test Architecture (Clean Tests, Testing API & Object Mother):** Avoid structural coupling and fragile tests. Structure unit and application tests in three layers: (1) readable `it(...)` specs speaking business intent with AAA (`// Arrange`, `// Act`, `// Assert`) and `should_[expected_result]_when_[condition]`; (2) Testing API / Builders (`tests/support/builders/`) encapsulating mocks/stubs behind `given...`, `when...`, `then...` methods; (3) Object Mothers (`tests/support/mothers/`) centralizing valid test data creation.
  - **Unit tests:** Test entities, use cases and services in isolation with mocks/stubs. Follow the explicit AAA pattern (`// Arrange`, `// Act`, `// Assert`) and name tests using `should_[expected_result]_when_[condition]`.
  - **Integration tests:** Test REST endpoints with an HTTP test client against an in-memory or ephemeral database, verifying JWT auth, `gameId` filtering and end-to-end save/retrieve progress flows.
  - **Contract alignment:** Verify that responses and error payloads match `docs/openapi.yaml`.
- **Decision authority.** The assignment brief, `docs/openapi.yaml` and existing docs are reference material. Bring architectural or contract proposals to the team for approval before editing.

## From discussion to commit

1. The coordinator discusses one decision, endpoint or architectural change at a time. Agree on the intended outcome and how the user will verify it. Reopen the discussion if the scope changes.
2. Delegate only the work that needs a specialist. Assign architecture, Clean Architecture boundaries and OpenAPI contract changes to `designer`, and approved TypeScript code, tooling and tests to `implementer`. Share the objective, phase, accepted decisions, relevant excerpts and acceptance criteria.
3. The responsible agent reports the changed files, contract alignment, verification results (build, lint, unit/integration tests) and open questions. The coordinator checks the delivery against the agreed scope and summarizes the request, decisions, evidence and revisions for the user. The user accepts the result or returns it for discussion.
4. After the user accepts the work, assign `ai_usage_reviewer` with the coordinator's summary and supporting evidence. The agent appends an English entry to `AI_USAGE.md` using `docs/references/plantilla de IA.md` and preserving existing history, recording only evidenced AI errors. The user reviews the entry.
5. The coordinator proposes a scoped Conventional Commit message in English, confirms the target branch with the user and obtains explicit approval before committing. Follow the branch and pull request workflow in `README.md`. Specialist assignments confer no authority to commit, push or publish.

## Resuming work

Keep shared rules in this file and coordination instructions in `docs/ORCHESTRATOR.md`. When resuming a task, inspect the active branch, `git status`, `docs/openapi.yaml`, `AI_USAGE.md` and current source files before describing the project state. Identify open proposals and pending checks.