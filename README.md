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

_TODO: Clean Architecture layers of the backend and the embedded layer diagram._

## Design Patterns

_TODO._

## SOLID Principles

_TODO._

## AOP

_TODO._

## Getting Started

_TODO: prerequisites, installation and the command to run the API locally._

## Running Tests

_TODO._

## AI Usage Documentation

AI tools are used in this project under mandatory documentation. See [AI_USAGE.md](AI_USAGE.md).

## Contributing

### Commit convention

Commit messages are written in English and follow [Conventional Commits](https://www.conventionalcommits.org/)
with a scope:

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
