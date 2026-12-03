# HexaBlock Suite — Backend

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
<!-- TODO: add CI and test badges once the pipeline exists. -->

> REST API for the HexaBlock Suite game client.

## Description

HexaBlock Suite bundles four hexagonal puzzle games on one generic engine. This repository holds the
REST API that the game client uses to authenticate players, sync their progress, publish global
leaderboards and serve level definitions for Hexa Fit and Hexa Sort.

- **Tech stack:** Node.js + TypeScript
- **Game client:** [hexablock-suite-app](https://github.com/Brillem/hexablock-suite-app)

## API contract

The contract is written first and lives in [`docs/openapi.yaml`](docs/openapi.yaml) (OpenAPI 3.1). It is the
single source of truth shared with the game client.

| Area | Endpoints | Authentication |
|------|-----------|----------------|
| Auth | `POST /auth/register`, `POST /auth/login` | None; both return a JWT |
| Progress | `GET /progress`, `GET /progress/{gameId}`, `POST /progress/{gameId}/entries` | JWT |
| Leaderboard | `GET /leaderboard/{gameId}` | JWT |
| Levels | `GET /levels/{gameId}`, `GET /levels/{gameId}/{levelId}` | None |
| Levels | `PUT /levels/{gameId}/{levelId}` | JWT with the `admin` role |

Key rules:

- **One progress record per player and `gameId`.** The client sends the entries produced by its progress
  model, and the server merges them, keeping the best result: highest score for Hexa Lines and Hexa
  Merge, most stars per level for Hexa Fit and fewest moves per level for Hexa Sort.
- **Generic level format.** Every level shares a common block (`gameId`, `levelId`, `order`, `board`) and
  adds one section named after its `gameId`.
- **Consistent errors.** Every error response has the shape `{ "error": { "code", "message", "details" } }`.

## Architecture

The backend follows four Clean Architecture layers. Dependencies point inward:

1. `src/domain/` contains framework-independent entities and rules.
2. `src/application/` contains use cases, ports and cross-cutting aspects.
3. `src/adapters/` contains controllers, DTOs, mappers and adapter implementations.
4. `src/infrastructure/` contains HTTP, configuration, middleware, Swagger and drivers.

`src/main.ts` is the composition root. It wires the PostgreSQL client, health-check driver, use case,
logging decorator, controller and HTTP application.

## Design Patterns

_TODO._

## SOLID Principles

_TODO._

## AOP

_TODO._

## Getting Started

Prerequisites: Node.js 22.12 or later and npm.

```sh
npm ci
```

Copy `.env.example` to `.env` and set local values for the required environment variables. Start the
local PostgreSQL service and then the development server with:

```sh
docker compose up -d
npm run dev
```

The health endpoint is available at `/health`, and the OpenAPI UI at `/api/docs`.
Apply schema migrations locally with `npm run db:migrate:dev`. In production, build the application
and run `npm run db:migrate` before starting the server.

## Running Tests

Run the unit tests without Docker with `npm test`, or include unit coverage with:

```sh
npm run test:coverage
```

Integration tests use a running PostgreSQL database configured by `DATABASE_URL`:

```sh
npm run test:integration
```

Use `npm run typecheck`, `npm run lint`, `npm run check:architecture` and `npm run build` for the
remaining local checks.

## AI Usage Documentation

AI tools are used in this project under mandatory documentation. See [AI_USAGE.md](AI_USAGE.md).

## Contributing

### Commit convention

Commit messages are written in English and follow [Conventional Commits](https://www.conventionalcommits.org/)
with a required English scope:

```text
feat(progress): merge score entries into the player record
fix(auth): reject expired tokens
docs(api): document leaderboard tie-breaking
```

### Branch workflow

- `main` is protected: no direct pushes, every change goes through a pull request.
- Create a branch per change: `feat/<scope>-<short-name>`, `fix/<scope>-<short-name>`, `docs/<short-name>`.
- Open a pull request to `main` and wait for at least one approval before merging.

## License

This project is licensed under the [MIT License](LICENSE).
