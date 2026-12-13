# HexaBlock Suite — Backend

[![CI](https://github.com/Brillem/hexablock-suite-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/Brillem/hexablock-suite-backend/actions/workflows/ci.yml)
![Tests: Unit & Integration (Vitest)](https://img.shields.io/badge/tests-Unit%20%2B%20Integration%20(Vitest)-6E9F18.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

> Provider-neutral REST API for the **HexaBlock Suite** hexagonal puzzle platform, built with Node.js, TypeScript, Express 5, and PostgreSQL under strict four-layer Clean Architecture.

---

## Description & Tech Stack

**HexaBlock Suite** bundles four hexagonal puzzle variants — **Hexa Lines** (`lines`), **Hexa Fit** (`fit`), **Hexa Sort** (`sort`), and **Hexa Merge** (`merge`). All gameplay mechanics, board simulation, and the generic game engine live in the Flutter client ([`hexablock-suite-app`](https://github.com/Brillem/hexablock-suite-app)).

This repository provides the REST API that the client consumes to:
- **Authenticate players** with username/password credentials and stateless JWT bearer tokens (`player` and `admin` roles).
- **Synchronize player progress** using one merged record per `(user, gameId)` (highest score for `lines`/`merge`, plus the highest tile reached for `merge`, highest stars per level for `fit`, fewest moves per level for `sort`).
- **Serve paginated global leaderboards** parameterized by `gameId` (and `levelId` for level-based games) with deterministic tie-breaking.
- **Publish and manage level definitions** for level-based variants (`fit` and `sort`) under a polymorphic schema with public reads and admin-protected writes.
- **Monitor service health** against live PostgreSQL connectivity (`GET /health`).

### Tech Stack

| Category | Technology | Version (`package.json`) | Purpose |
| --- | --- | --- | --- |
| **Runtime** | Node.js (ESM) | `>=22.12.0` | JavaScript runtime |
| **Language** | TypeScript | `^5.8.2` | Strict static typing |
| **HTTP Framework** | Express | `^5.1.0` | REST routing and middleware pipeline |
| **Database Driver** | `pg` (PostgreSQL 16) | `^8.23.1` | Parameterized SQL queries & connection pooling |
| **Validation** | Zod | `^4.6.7` | Environment configuration validation |
| **Authentication** | `jsonwebtoken` + `bcryptjs` | `^9.0.3` / `^3.0.3` | JWT signing/verification & password hashing |
| **API Documentation** | `swagger-ui-express` + OpenAPI 3.1 | `^5.0.1` | Interactive Swagger UI at `/api/docs` |
| **Testing** | Vitest + Supertest + `@vitest/coverage-v8` | `^5.1.2` / `^7.0.0` / `^5.1.2` | Unit, HTTP/PostgreSQL integration & coverage |
| **Quality & Git Hooks** | ESLint (`typescript-eslint`), Commitlint, Husky | `^9.22.0` / `^19.8.1` / `^9.1.7` | Linting, Conventional Commits & architecture guard |

---

## Architecture (Clean Architecture)

The backend enforces **Clean Architecture** across four explicit concentric layers with a strict **Dependency Rule**: source-code dependencies always point inward. Inner layers (`domain` and `application`) never import Express, PostgreSQL (`pg`), JWT, or BCrypt libraries.

This boundary is verified automatically on every pull request and push via [`scripts/check-clean-architecture.mjs`](scripts/check-clean-architecture.mjs) (`npm run check:architecture`), which checks that:
- `src/domain/` imports only from `src/domain/`.
- `src/application/` imports only from `src/application/` and `src/domain/` (plus `node:crypto` for UUID generation).
- `src/adapters/` never imports `pg`, `express`, `jsonwebtoken`, `bcryptjs`, or `bcrypt`.
- `src/domain/` and `src/application/` never import external runtime packages.

### Layer Mapping

| Layer | Name | Folders | Responsibility |
| --- | --- | --- | --- |
| **Layer 1** | Domain | [`src/domain/`](src/domain/) | Framework-free entities, value objects, domain errors, board shapes, level validators, progress records, and ranking policies |
| **Layer 2** | Application | [`src/application/`](src/application/) | Use cases implementing `ICommandService<TCommand, TResult>`, ports (interfaces), `AuthPrincipal`, and SOLID AOP decorators |
| **Layer 3** | Interface Adapters | [`src/adapters/`](src/adapters/) | HTTP-agnostic controllers, DTOs, static mappers, `ISQLDatabaseClient`, and SQL repository adapters |
| **Layer 4** | Frameworks & Infrastructure | [`src/infrastructure/`](src/infrastructure/), [`src/main.ts`](src/main.ts) | Express app/routes/middlewares, Swagger UI, Zod env config, `PostgresDatabaseClient`, migration runner, level seeder CLI, JWT/BCrypt drivers, and composition root |

### Source Directory Tree

```text
src/
├── main.ts                          # Composition root (DI wiring, AOP decorators, graceful shutdown)
├── domain/                          # Layer 1 — Domain
│   ├── auth/                        # User, Username
│   ├── errors/                      # DomainError + 7 contract-mapped error subclasses
│   ├── health/                      # HealthStatus
│   ├── leaderboard/                 # IRankingPolicy, HighScore/Stars/FewestMoves policies, models
│   ├── levels/                      # StoredLevel<TConfig>, IBoardShapeSpec, ILevelValidator<TConfig>, Color
│   ├── progress/                    # ProgressRecord<TEntry>, ScoreRecord, FitRecord, SortRecord
│   └── shared/                      # GameId, LevelGameId, UserRole
├── application/                     # Layer 2 — Application
│   ├── aspects/                     # LoggingCommandServiceDecorator, AuthorizationCommandServiceDecorator
│   ├── ports/                       # ICommandService, ILevelExistencePort, repository/security/logger ports
│   ├── security/                    # AuthPrincipal
│   └── use-cases/                   # 10 use cases + command/query models
├── adapters/                        # Layer 3 — Interface Adapters
│   ├── controllers/                 # Auth, Health, Leaderboard, Level, Progress controllers
│   ├── dtos/                        # Request/response transport DTOs
│   ├── mappers/                     # Static Domain ↔ DTO mappers
│   └── persistence/sql/             # ISQLDatabaseClient + 4 SQL*RepositoryAdapter classes
└── infrastructure/                  # Layer 4 — Frameworks & Infrastructure
    ├── config/                      # env.ts (Zod), corsOrigin.ts
    ├── database/                    # PostgresDatabaseClient, MigrationRunner, migrate.ts, LevelSeeder, FsLevelFileSource, seed.ts
    ├── drivers/                     # ConsoleLogger, HealthCheckDriver
    ├── http/                        # app.ts, swagger.ts, middleware/ (cors, jwt-auth, not-found, error-handler), routes/
    └── security/                    # BcryptPasswordHasher, JwtTokenService
```

### Layered Architecture Diagram

```mermaid
flowchart TD
  subgraph L4["Layer 4 — Infrastructure & Composition Root (src/infrastructure, src/main.ts)"]
    HTTP["Express App, Routes & Middlewares<br/>(CORS, JWT Auth, Swagger, Error Handler)"]
    PG["PostgresDatabaseClient (pg)"]
    SEC["JwtTokenService & BcryptPasswordHasher"]
    CLI["MigrationRunner & LevelSeeder CLI"]
  end

  subgraph L3["Layer 3 — Interface Adapters (src/adapters)"]
    CTRL["Controllers, DTOs & Mappers"]
    SQLA["SQL*RepositoryAdapters"]
    SQLP["ISQLDatabaseClient"]
  end

  subgraph L2["Layer 2 — Application (src/application)"]
    AOP["AOP Decorators<br/>(Logging, Authorization)"]
    UC["10 Use Cases<br/>(ICommandService&lt;TCommand, TResult&gt;)"]
    PORTS["Application Ports<br/>(Repositories, ILevelExistencePort, Security, Logger)"]
  end

  subgraph L1["Layer 1 — Domain (src/domain)"]
    DOM["Entities, Value Objects, DomainError Hierarchy,<br/>ProgressRecord&lt;TEntry&gt;, StoredLevel&lt;TConfig&gt;,<br/>IBoardShapeSpec, ILevelValidator&lt;TConfig&gt;, IRankingPolicy"]
  end

  HTTP --> CTRL
  CTRL --> AOP
  AOP --> UC
  UC --> PORTS
  UC --> DOM
  SQLA -. implements .-> PORTS
  SQLA --> SQLP
  PG -. implements .-> SQLP
  SEC -. implements .-> PORTS
  CLI --> UC
  CLI --> PG
```

> **Class Diagram Reference:** An editable UML class diagram is versioned at [`docs/backend_class_diagram.drawio`](docs/backend_class_diagram.drawio). Its visual update to reflect recent additions (such as `ILevelExistencePort`, `GetGameProgressUseCase`, `MigrationRunner`, `LevelSeeder`, and CORS middleware) will be completed in a dedicated PR.

### Architectural Decision — SQL Repository Adapters in Layer 3

Rather than placing SQL repository implementations in Layer 4 alongside `pg.Pool`, all four SQL repositories ([`SQLUserRepositoryAdapter`](src/adapters/persistence/sql/SQLUserRepositoryAdapter.ts), [`SQLLevelRepositoryAdapter`](src/adapters/persistence/sql/SQLLevelRepositoryAdapter.ts), [`SQLProgressRepositoryAdapter`](src/adapters/persistence/sql/SQLProgressRepositoryAdapter.ts), and [`SQLLeaderboardRepositoryAdapter`](src/adapters/persistence/sql/SQLLeaderboardRepositoryAdapter.ts)) live in **Layer 3 (`src/adapters/persistence/sql/`)**.

- They implement **Layer 2** repository ports (`IUserRepository`, `ILevelRepository`, `IProgressRepository`, `ILeaderboardRepository`) and depend solely on the minimal Layer 3 gateway [`ISQLDatabaseClient`](src/adapters/persistence/sql/ISQLDatabaseClient.ts) (`query<TRow>(sql, params)`).
- [`PostgresDatabaseClient`](src/infrastructure/database/PostgresDatabaseClient.ts) in **Layer 4** acts as a thin Adapter/Humble Object around `pg.Pool` implementing `ISQLDatabaseClient`.
- **Benefits:** Layer 3 stays 100% free of `pg` imports (enforced by `scripts/check-clean-architecture.mjs`), SQL query construction and row-to-domain mapping can be unit-tested instantaneously in memory with `FakeSQLDatabaseClient`, and swapping the SQL driver requires touching only Layer 4.

### Variant Extensibility & Generic Abstractions

To satisfy the Open/Closed Principle for future game variants without duplicating tables, controllers, or use-case branches, the backend combines a **`gameId`-parameterized polymorphic database schema** with **generic and polymorphic TypeScript abstractions**:

| Mechanism | Real Implementation | How It Supports a 5th Game Variant |
| --- | --- | --- |
| **Polymorphic SQL Schema** | [`migrations/001_initial_schema.sql`](migrations/001_initial_schema.sql) (`levels`, `score_progress`, `level_progress`) | `game_id` is an unconstrained `TEXT` column; level `board` and `config` payloads are stored as `JSONB`. Adding a 5th game requires zero new tables or migrations. |
| **Generic Level Model & Validators** | [`StoredLevel<TConfig>`](src/domain/levels/StoredLevel.ts), [`ILevelValidator<TConfig>`](src/domain/levels/ILevelValidator.ts), [`IBoardShapeSpec`](src/domain/levels/IBoardShapeSpec.ts) | `PutLevelUseCase` selects the matching `ILevelValidator` via `supports(gameId)`. Adding a new level-based variant means registering a new validator strategy in `src/main.ts`. |
| **Polymorphic Ranking Policies** | [`IRankingPolicy`](src/domain/leaderboard/IRankingPolicy.ts), [`GetLeaderboardUseCase`](src/application/use-cases/GetLeaderboardUseCase.ts) | `GetLeaderboardUseCase` resolves the variant's ordering policy via `supports(gameId)` without branching on game names inside the sorting logic. |
| **Generic Progress Hierarchy** | [`ProgressRecord<TEntry>`](src/domain/progress/ProgressRecord.ts) (`ScoreRecord`, `FitRecord`, `SortRecord`) | Encapsulates improvement-only merge semantics per variant behind a common abstract generic base class. |
| **Generic Command & SQL Ports** | [`ICommandService<TCommand, TResult>`](src/application/ports/ICommandService.ts), [`ISQLDatabaseClient.query<TRow>()`](src/adapters/persistence/sql/ISQLDatabaseClient.ts) | Uniform execution contract for all 10 use cases and AOP decorators, plus type-safe row mapping across all SQL repositories. |

---

## Design Patterns (GoF)

| Pattern | Category | Where | Purpose |
| --- | --- | --- | --- |
| **Decorator** | Structural | [`LoggingCommandServiceDecorator`](src/application/aspects/LoggingCommandServiceDecorator.ts), [`AuthorizationCommandServiceDecorator`](src/application/aspects/AuthorizationCommandServiceDecorator.ts) | Composes cross-cutting logging and role-based authorization around any `ICommandService<TCommand, TResult>` without modifying use cases |
| **Adapter** | Structural | [`PostgresDatabaseClient`](src/infrastructure/database/PostgresDatabaseClient.ts), [`SQLUserRepositoryAdapter`](src/adapters/persistence/sql/SQLUserRepositoryAdapter.ts), [`SQLLevelRepositoryAdapter`](src/adapters/persistence/sql/SQLLevelRepositoryAdapter.ts), [`SQLProgressRepositoryAdapter`](src/adapters/persistence/sql/SQLProgressRepositoryAdapter.ts), [`SQLLeaderboardRepositoryAdapter`](src/adapters/persistence/sql/SQLLeaderboardRepositoryAdapter.ts), [`BcryptPasswordHasher`](src/infrastructure/security/BcryptPasswordHasher.ts), [`JwtTokenService`](src/infrastructure/security/JwtTokenService.ts) | Adapts external libraries (`pg`, `bcryptjs`, `jsonwebtoken`) and SQL row mappings to inner-layer ports |
| **Strategy** | Behavioral | [`IRankingPolicy`](src/domain/leaderboard/IRankingPolicy.ts) ([`HighScoreRankingPolicy`](src/domain/leaderboard/HighScoreRankingPolicy.ts), [`StarsRankingPolicy`](src/domain/leaderboard/StarsRankingPolicy.ts), [`FewestMovesRankingPolicy`](src/domain/leaderboard/FewestMovesRankingPolicy.ts)), [`ILevelValidator`](src/domain/levels/ILevelValidator.ts) ([`FitLevelValidator`](src/domain/levels/FitLevelValidator.ts), [`SortLevelValidator`](src/domain/levels/SortLevelValidator.ts)), [`IBoardShapeSpec`](src/domain/levels/IBoardShapeSpec.ts) ([`RadiusBoardShape`](src/domain/levels/RadiusBoardShape.ts), [`CustomBoardShape`](src/domain/levels/CustomBoardShape.ts)) | Encapsulates interchangeable variant-specific ranking, level validation, and hexagonal board geometry rules |
| **Command** | Behavioral | [`ICommandService`](src/application/ports/ICommandService.ts) + commands/queries in [`src/application/use-cases/`](src/application/use-cases/) | Encapsulates every use-case invocation as a single `execute(command)` contract, enabling uniform AOP decoration |
| **Factory Method** | Creational | [`Username.create`](src/domain/auth/Username.ts), [`createApp`](src/infrastructure/http/app.ts), [`createErrorHandler`](src/infrastructure/http/middleware/error-handler.ts), [`createCorsMiddleware`](src/infrastructure/http/middleware/cors.ts) | Enforces invariant validation at creation time (`Username`) and builds configured Express apps/middlewares with injected dependencies |

> **Architectural Criterion — Deliberately Omitted Patterns:** A third AOP caching decorator (e.g., for leaderboards) was intentionally **not** added. Given that progress syncs mutate leaderboard rankings continuously and the database already maintains dedicated partial leaderboard indexes in [`migrations/001_initial_schema.sql`](migrations/001_initial_schema.sql), introducing in-memory caching would add invalidation complexity and risk architectural drift without an operational bottleneck. Likewise, dependency injection is composed explicitly in [`src/main.ts`](src/main.ts) (Pure DI) rather than through a reflection-based DI container or AOP framework.

---

## SOLID Principles

### S — Single Responsibility Principle (SRP)

Each module has one clear reason to change: [`Username`](src/domain/auth/Username.ts) encapsulates username format invariants independently of persistence or HTTP parsing; mappers convert DTOs; controllers delegate to use cases; and [`createErrorHandler`](src/infrastructure/http/middleware/error-handler.ts) is the sole formatter of HTTP error responses.

```ts
// src/domain/auth/Username.ts
export class Username {
  private constructor(private readonly value: string) {}

  static create(raw: string): Username {
    const details: { field: string; message: string }[] = [];
    if (raw.length < 3 || raw.length > 20) {
      details.push({ field: 'username', message: 'Must be between 3 and 20 characters.' });
    }
    if (!/^[A-Za-z0-9_]+$/.test(raw)) {
      details.push({
        field: 'username',
        message: 'May contain only letters, numbers, and underscores.',
      });
    }
    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }
    return new Username(raw);
  }
}
```

### O — Open/Closed Principle (OCP)

Ranking and level validation are open for extension (new game variants) and closed for modification in the orchestrating use cases. [`GetLeaderboardUseCase`](src/application/use-cases/GetLeaderboardUseCase.ts) delegates sorting to an injected list of [`IRankingPolicy`](src/domain/leaderboard/IRankingPolicy.ts) strategies, and [`PutLevelUseCase`](src/application/use-cases/PutLevelUseCase.ts) delegates domain validation to [`ILevelValidator<TConfig>`](src/domain/levels/ILevelValidator.ts).

```ts
// src/domain/leaderboard/IRankingPolicy.ts
export interface IRankingPolicy {
  supports(gameId: GameId): boolean;
  compare(left: LeaderboardItem, right: LeaderboardItem): number;
}
```

```ts
// src/application/use-cases/GetLeaderboardUseCase.ts (excerpt)
const policy = this.rankingPolicies.find((candidate) => candidate.supports(query.gameId));
if (!policy) throw new ValidationError('The request is not valid.', [
  { field: 'gameId', message: 'No ranking policy supports this game.' },
]);
```

### L — Liskov Substitution Principle (LSP)

Subtypes of [`ProgressRecord<TEntry>`](src/domain/progress/ProgressRecord.ts) ([`ScoreRecord`](src/domain/progress/ScoreRecord.ts), [`FitRecord`](src/domain/progress/FitRecord.ts), [`SortRecord`](src/domain/progress/SortRecord.ts)) and implementations of [`IBoardShapeSpec`](src/domain/levels/IBoardShapeSpec.ts) ([`RadiusBoardShape`](src/domain/levels/RadiusBoardShape.ts), [`CustomBoardShape`](src/domain/levels/CustomBoardShape.ts)) are fully substitutable wherever their base abstraction is expected, preserving contract invariants without throwing unsupported-operation exceptions.

```ts
// src/domain/progress/ProgressRecord.ts
export abstract class ProgressRecord<TEntry extends ProgressEntry> {
  protected constructor(
    protected readonly userId: string,
    protected readonly gameId: GameId,
  ) {}

  getUserId(): string { return this.userId; }
  getGameId(): GameId { return this.gameId; }

  abstract merge(entries: readonly TEntry[], now: Date): void;
}
```

### I — Interface Segregation Principle (ISP)

Clients are never forced to depend on methods they do not use. [`GetLeaderboardUseCase`](src/application/use-cases/GetLeaderboardUseCase.ts) and [`SyncProgressUseCase`](src/application/use-cases/SyncProgressUseCase.ts) only need to check whether a level exists, so they depend on the narrow [`ILevelExistencePort`](src/application/ports/ILevelExistencePort.ts) rather than the full [`ILevelRepository`](src/application/ports/ILevelRepository.ts) CRUD interface (which extends it).

```ts
// src/application/ports/ILevelExistencePort.ts
export interface ILevelExistencePort {
  exists(gameId: LevelGameId, levelId: number): Promise<boolean>;
}
```

```ts
// src/application/ports/ILevelRepository.ts
export interface ILevelRepository extends ILevelExistencePort {
  findByGame(gameId: LevelGameId, updatedSince?: Date): Promise<StoredLevel[]>;
  findById(gameId: LevelGameId, levelId: number): Promise<StoredLevel | null>;
  save<TConfig>(level: StoredLevel<TConfig>): Promise<StoredLevel<TConfig>>;
}
```

### D — Dependency Inversion Principle (DIP)

High-level use cases and Layer 3 adapters depend on abstractions, never concrete infrastructure drivers. [`ISQLDatabaseClient`](src/adapters/persistence/sql/ISQLDatabaseClient.ts) decouples all SQL repositories and [`HealthCheckDriver`](src/infrastructure/drivers/HealthCheckDriver.ts) from [`PostgresDatabaseClient`](src/infrastructure/database/PostgresDatabaseClient.ts) (`pg.Pool`), and all controllers depend on [`ICommandService<TCommand, TResult>`](src/application/ports/ICommandService.ts) rather than concrete use cases or decorators.

```ts
// src/adapters/persistence/sql/ISQLDatabaseClient.ts
export interface ISQLDatabaseClient {
  query<TRow>(sql: string, params?: readonly unknown[]): Promise<TRow[]>;
}
```

---

## AOP — Cross-Cutting Concerns (SOLID-Based)

Following **Mark Seemann's** SOLID-based AOP architecture, cross-cutting concerns are implemented through the **Decorator + Command + DIP** pattern over [`ICommandService<TCommand, TResult>`](src/application/ports/ICommandService.ts) — with **zero external AOP libraries, proxies, or runtime reflection**.

- Controllers depend only on `ICommandService<TCommand, TResult>`.
- Use cases stay focused purely on business logic.
- Only the composition root ([`src/main.ts`](src/main.ts)) wraps use cases with decorators in a clear, type-safe chain.

### Implemented Aspects

| Aspect | File | Coverage & Behavior |
| --- | --- | --- |
| **Structured Observability & Logging** | [`LoggingCommandServiceDecorator`](src/application/aspects/LoggingCommandServiceDecorator.ts) | Wraps all 10 use cases. Generates a pure `executionId` per call, measures latency using an injectable clock (`now`, default `performance.now()`) for deterministic unit tests, emits a `warn` log when duration meets/exceeds `slowThresholdMs` (default `500 ms`), recursively redacts sensitive keys (`password`, `passwordHash`, `token`, `secret`, `authorization`, `authContext`, etc.) as `"[REDACTED]"`, truncates strings > 200 chars, summarizes arrays > 5 items (`{ count, sample }`), and differentiates `DomainError` rejections (`logger.warn`, no stack trace) from unexpected errors (`logger.error`, with stack trace) while always rethrowing the original error. |
| **Role-Based Authorization** | [`AuthorizationCommandServiceDecorator`](src/application/aspects/AuthorizationCommandServiceDecorator.ts) | Wraps every authenticated use case (`PutLevel` for `['admin']`; `GetAllProgress`, `GetGameProgress`, `SyncProgress`, and `GetLeaderboard` for `['player', 'admin']`). Enforces `command.authContext !== null` (`UnauthorizedError` → `401`) and role membership (`ForbiddenError` → `403`) before delegating to the inner use case. |

### Composition Root Wiring (`src/main.ts`)

```ts
// src/main.ts (excerpt)
const putLevelService = new LoggingCommandServiceDecorator(
  new AuthorizationCommandServiceDecorator(
    new PutLevelUseCase<FitLevelConfig | SortLevelConfig>(levelRepository, levelValidators),
    ['admin'],
  ),
  logger,
  'PutLevel',
);
```

---

## API Endpoints & OpenAPI Contract

The authoritative API contract is [`docs/openapi.yaml`](docs/openapi.yaml) (OpenAPI 3.1.0), shared with `hexablock-suite-app`. When the server is running:
- **Interactive Swagger UI:** `GET /api/docs`
- **Raw OpenAPI YAML:** `GET /api/openapi.yaml`

All error responses follow the consistent envelope `{ "error": { "code": "...", "message": "...", "details"?: [...] } }`.

| Method | Path | Auth / Role | Success Response | Error Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | Public | `200` (`{ "status": "ok" }`) | `500` (`INTERNAL_SERVER_ERROR`) |
| `POST` | `/auth/register` | Public | `201` (`AuthResponse`: JWT + user) | `400` (`VALIDATION_ERROR`), `409` (`USERNAME_TAKEN`) |
| `POST` | `/auth/login` | Public | `200` (`AuthResponse`: JWT + user) | `400` (`VALIDATION_ERROR`), `401` (`INVALID_CREDENTIALS`) |
| `GET` | `/progress` | JWT (`player`, `admin`) | `200` (`ProgressRecord[]`) | `401` (`UNAUTHORIZED`) |
| `GET` | `/progress/{gameId}` | JWT (`player`, `admin`) | `200` (`ProgressRecord`) | `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`) |
| `POST` | `/progress/{gameId}/entries` | JWT (`player`, `admin`) | `200` (merged `ProgressRecord`) | `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `404` (`LEVEL_NOT_FOUND`), `422` (`ENTRY_TYPE_MISMATCH`) |
| `GET` | `/leaderboard/{gameId}` | JWT (`player`, `admin`) | `200` (`LeaderboardPage`) | `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `404` (`LEVEL_NOT_FOUND`) |
| `GET` | `/levels/{levelGameId}` | Public | `200` (`StoredLevel[]`, optional `updatedSince`) | `400` (`VALIDATION_ERROR`) |
| `GET` | `/levels/{levelGameId}/{levelId}` | Public | `200` (`StoredLevel`) | `400` (`VALIDATION_ERROR`), `404` (`LEVEL_NOT_FOUND`) |
| `PUT` | `/levels/{levelGameId}/{levelId}` | JWT (`admin`) | `200` (replaced) / `201` (created) (`StoredLevel`) | `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`) |

---

## Getting Started, Environment Variables, Docker & Deployment

### Prerequisites

- **Node.js** `>= 22.12.0` and **npm**
- **Docker** (optional, recommended for local PostgreSQL 16 via [`docker-compose.yml`](docker-compose.yml)) or an accessible PostgreSQL 16 instance

### Installation

```sh
git clone https://github.com/Brillem/hexablock-suite-backend.git
cd hexablock-suite-backend
npm ci
```

Copy [`.env.example`](.env.example) to `.env` and set your local values (never commit `.env` or real secrets).

### Environment Variables

Validated at startup by Zod in [`src/infrastructure/config/env.ts`](src/infrastructure/config/env.ts):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | Yes | — | TCP port to bind (`1`–`65535`, e.g. `3000`) |
| `DATABASE_URL` | Yes | — | PostgreSQL connection URL (e.g. `postgresql://user:password@localhost:5432/hexablock_suite`) |
| `JWT_SECRET` | Yes | — | HMAC signing secret for JWTs (minimum 32 characters) |
| `BCRYPT_SALT_ROUNDS` | No | `10` | BCrypt cost factor (`4`–`15`) |
| `NODE_ENV` | Yes | — | Runtime environment (`development`, `test`, or `production`) |
| `CORS_ORIGIN` | No | `*` | `*` for wildcard CORS or a comma-separated allowlist of origins |

### Running Locally (Docker Compose vs. Existing PostgreSQL)

**Option A — With Docker Compose (PostgreSQL 16):**

```sh
docker compose up -d
npm run db:migrate:dev
npm run db:seed:dev
npm run dev
```

**Option B — With a local/remote PostgreSQL instance:**

Set `DATABASE_URL` in `.env`, then run:

```sh
npm run db:migrate:dev
npm run db:seed:dev
npm run dev
```

**Production build & run:**

```sh
npm run build
npm run db:migrate
npm run db:seed
npm start
```

> Both `db:migrate` (`migrations/001_initial_schema.sql`, tracked in `schema_migrations`) and `db:seed` (loads `seeds/levels/fit/` and `seeds/levels/sort/`, ignoring `index.json`, through the domain validation pipeline) are **idempotent**.

### Cloud Deployment (Render + Neon)

The runtime is provider-neutral (no vendor SDKs or `render.yaml`), and supports managed PostgreSQL + PaaS deployment out of the box:
- [`src/main.ts`](src/main.ts) binds to `0.0.0.0:$PORT`, verifies PostgreSQL connectivity before serving, and handles `SIGTERM`/`SIGINT` for graceful HTTP server and pool shutdown.
- [`PostgresDatabaseClient`](src/infrastructure/database/PostgresDatabaseClient.ts) enables TLS automatically when `DATABASE_URL` includes `sslmode=require` or `NODE_ENV=production` (compatible with Neon).
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml) includes a `deploy-render` job that triggers `${{ secrets.RENDER_DEPLOY_HOOK_URL }}` automatically on pushes to `main` **only after** `clean-architecture-guard` and `automated-tests` pass.

---

## Running Tests & Testing Philosophy

### Verification Commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run all fast, in-memory unit tests (`tests/unit/`) — no Docker required |
| `npm run test:coverage` | Run unit tests with V8 coverage report |
| `npm run test:integration` | Run HTTP & PostgreSQL 16 integration tests (`tests/integration/`, serialized via `--no-file-parallelism`) |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm run check:architecture` | Run `node scripts/check-clean-architecture.mjs` to verify Clean Architecture boundaries |
| `npm run build` | Compile production output into `dist/` |

### Three-Layer Testing Philosophy

Tests follow a strict **three-layer architecture** designed to avoid structural coupling and fragile mocks:

1. **Readable Specs (`tests/unit/` and `tests/integration/`):** Every test follows the explicit AAA pattern (`// Arrange`, `// Act`, `// Assert`) and the naming convention `should_[expected_result]_when_[condition]`. Specs never import Object Mothers or manipulate fakes directly.
2. **Testing API / Builders ([`tests/support/builders/`](tests/support/builders/)):** Encapsulate setup, execution, assertions (`given...`, `when...`, `then...`), and `private readonly` test doubles ([`FakeSQLDatabaseClient`](tests/support/fakes/FakeSQLDatabaseClient.ts), [`FakeLevelFileSource`](tests/support/fakes/FakeLevelFileSource.ts)).
3. **Object Mothers ([`tests/support/mothers/`](tests/support/mothers/)):** Centralize valid test data generation (`UserMother`, `LevelMother`, `ProgressMother`, `LeaderboardMother`, `CredentialsMother`, etc.) and are invoked only by Builders.

Unit tests run in milliseconds with zero external dependencies, while integration tests verify real SQL constraints, migrations, JWT middleware, CORS headers, seeding idempotency, and end-to-end HTTP flows against PostgreSQL 16 with selective, count-verified `afterEach` cleanup.

---

## AI Usage Documentation, Contributing & License

### AI Usage Documentation

All generative AI assistance in this repository is documented transparently in [`AI_USAGE.md`](AI_USAGE.md), including tools/models, prompts, team decisions, verified AI errors and corrections, and a consolidated critical evaluation.

### Contributing

- **Conventional Commits (English + required scope):** Enforced locally by Husky + Commitlint ([`.commitlintrc.cjs`](.commitlintrc.cjs)) and in CI (`commit-lint` job).
  ```text
  feat(progress): merge score entries into the player record
  fix(auth): reject expired tokens
  docs(openapi): document GET /health endpoint
  ```
- **Branch & Pull Request Workflow:**
  - `main` is protected — all changes go through feature/fix/docs branches (`feat/<scope>-<short-name>`, `fix/<scope>-<short-name>`, `docs/<short-name>`) and pull requests using [`.github/pull_request_template.md`](.github/pull_request_template.md).
  - Pull requests require passing CI (`commit-lint`, `clean-architecture-guard`, `automated-tests`) and peer review before merging.

### License

This project is licensed under the [MIT License](LICENSE).
