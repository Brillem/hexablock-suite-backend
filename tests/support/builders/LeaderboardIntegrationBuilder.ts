import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import request from 'supertest';
import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import { LeaderboardController } from '../../../src/adapters/controllers/LeaderboardController.js';
import { SQLLeaderboardRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLeaderboardRepositoryAdapter.js';
import { SQLLevelRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import { AuthorizationCommandServiceDecorator } from '../../../src/application/aspects/AuthorizationCommandServiceDecorator.js';
import { LoggingCommandServiceDecorator } from '../../../src/application/aspects/LoggingCommandServiceDecorator.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { GetLeaderboardUseCase } from '../../../src/application/use-cases/GetLeaderboardUseCase.js';
import { FewestMovesRankingPolicy } from '../../../src/domain/leaderboard/FewestMovesRankingPolicy.js';
import { HighScoreRankingPolicy } from '../../../src/domain/leaderboard/HighScoreRankingPolicy.js';
import { StarsRankingPolicy } from '../../../src/domain/leaderboard/StarsRankingPolicy.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import { HealthCheckDriver } from '../../../src/infrastructure/drivers/HealthCheckDriver.js';
import { MigrationRunner } from '../../../src/infrastructure/database/MigrationRunner.js';
import { PostgresDatabaseClient } from '../../../src/infrastructure/database/PostgresDatabaseClient.js';
import { createApp } from '../../../src/infrastructure/http/app.js';
import { JwtAuthMiddleware } from '../../../src/infrastructure/http/middleware/jwt-auth.js';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService.js';

interface ResponseSnapshot {
  readonly status: number;
  readonly body: unknown;
}

interface TrackedUser {
  readonly id: string;
  readonly username: string;
}

interface TrackedLevel {
  readonly gameId: 'fit' | 'sort';
  readonly levelId: number;
}

export class LeaderboardIntegrationBuilder {
  private readonly tokens = new Map<string, string>();
  private readonly trackedUsers = new Map<string, TrackedUser>();
  private readonly trackedLevels = new Map<string, TrackedLevel>();
  private latestResponse: ResponseSnapshot | undefined;
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
  };
  private readonly tokenService = new JwtTokenService(
    'leaderboard-integration-test-secret-at-least-32-characters',
  );
  private readonly app: ReturnType<typeof createApp>;

  private constructor(private readonly databaseClient: PostgresDatabaseClient) {
    const repository = new SQLLeaderboardRepositoryAdapter(databaseClient);
    const levelRepository = new SQLLevelRepositoryAdapter(databaseClient);
    const service = new LoggingCommandServiceDecorator(
      new AuthorizationCommandServiceDecorator(
        new GetLeaderboardUseCase(repository, levelRepository, [
          new HighScoreRankingPolicy(),
          new StarsRankingPolicy(),
          new FewestMovesRankingPolicy(),
        ]),
        ['player', 'admin'],
      ),
      this.logger,
      'GetLeaderboard',
    );
    const healthService = new HealthCheckUseCase(new HealthCheckDriver(databaseClient));
    this.app = createApp(
      new HealthController(
        new LoggingCommandServiceDecorator(healthService, this.logger, 'HealthCheck'),
      ),
      this.logger,
      undefined,
      undefined,
      new JwtAuthMiddleware(this.tokenService),
      undefined,
      new LeaderboardController(service),
    );
  }

  static async create(): Promise<LeaderboardIntegrationBuilder> {
    const connectionUrl = process.env.DATABASE_URL;
    if (!connectionUrl) {
      throw new Error('DATABASE_URL must be set to run PostgreSQL integration tests.');
    }
    const databaseClient = new PostgresDatabaseClient(connectionUrl);
    try {
      await databaseClient.connect();
      const versionRows = await databaseClient.query<{ server_version_num: string }>(
        'SELECT current_setting($1) AS server_version_num',
        ['server_version_num'],
      );
      const majorVersion = Math.floor(Number(versionRows[0]?.server_version_num) / 10000);
      if (majorVersion !== 16) {
        throw new Error(`Integration tests require PostgreSQL 16; found major version ${majorVersion}.`);
      }
      await new MigrationRunner(databaseClient).run();
    } catch (error) {
      await databaseClient.disconnect();
      throw error;
    }
    return new LeaderboardIntegrationBuilder(databaseClient);
  }

  async close(): Promise<void> {
    await this.databaseClient.disconnect();
  }

  async givenUser(alias: string, username?: string): Promise<this> {
    const uniqueUsername = username ?? `l${randomUUID().replace(/-/g, '').slice(0, 17)}`;
    const rows = await this.databaseClient.query<{ id: string }>(
      `INSERT INTO users (username, password_hash, role)
       VALUES ($1, 'integration-placeholder-hash', 'player')
       RETURNING id`,
      [uniqueUsername],
    );
    const id = rows[0]?.id;
    if (!id) throw new Error('PostgreSQL did not return the inserted leaderboard user.');
    this.trackedUsers.set(alias, { id, username: uniqueUsername });
    this.tokens.set(alias, this.tokenService.sign({ userId: id, role: 'player' }));
    return this;
  }

  async givenLevel(gameId: 'fit' | 'sort', levelId: number): Promise<this> {
    await this.databaseClient.query(
      `INSERT INTO levels (game_id, level_id, level_order, board, config, updated_at)
       VALUES ($1, $2, $2, '{}'::jsonb, '{}'::jsonb, $3)`,
      [gameId, levelId, new Date('2026-01-01T00:00:00.000Z')],
    );
    this.trackedLevels.set(`${gameId}:${levelId}`, { gameId, levelId });
    return this;
  }

  async givenScore(
    alias: string,
    gameId: 'lines' | 'merge',
    bestScore: number,
    achievedAt: string,
  ): Promise<this> {
    const user = this.requireUser(alias);
    await this.databaseClient.query(
      `INSERT INTO score_progress (user_id, game_id, best_score, achieved_at)
       VALUES ($1, $2, $3, $4)`,
      [user.id, gameId, bestScore, new Date(achievedAt)],
    );
    return this;
  }

  async givenLevelResult(
    alias: string,
    gameId: 'fit' | 'sort',
    levelId: number,
    metric: number,
    achievedAt: string,
  ): Promise<this> {
    const user = this.requireUser(alias);
    await this.databaseClient.query(
      `INSERT INTO level_progress (user_id, game_id, level_id, stars, best_moves, achieved_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, gameId, levelId, gameId === 'fit' ? metric : null, gameId === 'sort' ? metric : null, new Date(achievedAt)],
    );
    return this;
  }

  async whenGetting(
    gameId: string,
    query: Record<string, string | number> = {},
    alias?: string,
  ): Promise<this> {
    const search = new URLSearchParams(
      Object.entries(query).map(([key, value]) => [key, String(value)]),
    ).toString();
    let testRequest = request(this.app).get(`/leaderboard/${gameId}${search ? `?${search}` : ''}`);
    const token = alias ? this.tokens.get(alias) : undefined;
    if (token) testRequest = testRequest.set('authorization', `Bearer ${token}`);
    const response = await testRequest;
    this.latestResponse = { status: response.status, body: response.body };
    return this;
  }

  thenStatusIs(status: number): this {
    expect(this.requireLatest().status).toBe(status);
    return this;
  }

  thenErrorIs(status: number, code: string, message?: string): this {
    expect(this.requireLatest().status).toBe(status);
    expect(this.requireLatest().body).toMatchObject({
      error: { code, ...(message === undefined ? {} : { message }) },
    });
    return this;
  }

  thenBodyMatches(expected: unknown): this {
    expect(this.requireLatest().body).toEqual(expected);
    return this;
  }

  thenUsernamesAre(...usernames: string[]): this {
    const body = this.requireLatest().body as { items: Array<{ username: string }> };
    expect(body.items.map((item) => item.username)).toEqual(usernames);
    return this;
  }

  thenRanksAre(...ranks: number[]): this {
    const body = this.requireLatest().body as { items: Array<{ rank: number }> };
    expect(body.items.map((item) => item.rank)).toEqual(ranks);
    return this;
  }

  thenTotalIs(total: number): this {
    expect((this.requireLatest().body as { total: number }).total).toBe(total);
    return this;
  }

  thenItemsContainOnlyMetric(metric: 'bestScore' | 'stars' | 'bestMoves'): this {
    const body = this.requireLatest().body as { items: Array<Record<string, unknown>> };
    const expectedKeys = ['rank', 'username', 'achievedAt', metric].sort();
    for (const item of body.items) {
      expect(Object.keys(item).sort()).toEqual(expectedKeys);
    }
    return this;
  }

  async cleanup(): Promise<void> {
    const users = [...this.trackedUsers.values()];
    const userIds = users.map((user) => user.id);
    const usernames = users.map((user) => user.username);
    const levels = [...this.trackedLevels.values()];
    const gameIds = levels.map((level) => level.gameId);
    const levelIds = levels.map((level) => level.levelId);

    if (userIds.length > 0) {
      await this.databaseClient.query('DELETE FROM score_progress WHERE user_id = ANY($1::uuid[])', [userIds]);
      await this.databaseClient.query('DELETE FROM level_progress WHERE user_id = ANY($1::uuid[])', [userIds]);
    }
    if (levels.length > 0) {
      await this.databaseClient.query(
        `DELETE FROM level_progress
         WHERE (game_id, level_id) IN (SELECT * FROM unnest($1::text[], $2::integer[]))`,
        [gameIds, levelIds],
      );
      await this.databaseClient.query(
        `DELETE FROM levels
         WHERE (game_id, level_id) IN (SELECT * FROM unnest($1::text[], $2::integer[]))`,
        [gameIds, levelIds],
      );
      const levelProgressCount = await this.databaseClient.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM level_progress
         WHERE (game_id, level_id) IN (SELECT * FROM unnest($1::text[], $2::integer[]))`,
        [gameIds, levelIds],
      );
      const levelCount = await this.databaseClient.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM levels
         WHERE (game_id, level_id) IN (SELECT * FROM unnest($1::text[], $2::integer[]))`,
        [gameIds, levelIds],
      );
      expect(levelProgressCount[0]?.count).toBe(0);
      expect(levelCount[0]?.count).toBe(0);
    }
    if (userIds.length > 0) {
      const scoreCount = await this.databaseClient.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM score_progress WHERE user_id = ANY($1::uuid[])',
        [userIds],
      );
      const progressCount = await this.databaseClient.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM level_progress WHERE user_id = ANY($1::uuid[])',
        [userIds],
      );
      expect(scoreCount[0]?.count).toBe(0);
      expect(progressCount[0]?.count).toBe(0);
    }
    if (usernames.length > 0) {
      await this.databaseClient.query('DELETE FROM users WHERE username = ANY($1::text[])', [usernames]);
      const userCount = await this.databaseClient.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM users WHERE username = ANY($1::text[])',
        [usernames],
      );
      expect(userCount[0]?.count).toBe(0);
    }
    this.tokens.clear();
    this.trackedUsers.clear();
    this.trackedLevels.clear();
  }

  private requireUser(alias: string): TrackedUser {
    const user = this.trackedUsers.get(alias);
    if (!user) throw new Error(`Leaderboard user '${alias}' has not been created.`);
    return user;
  }

  private requireLatest(): ResponseSnapshot {
    if (!this.latestResponse) throw new Error('A leaderboard HTTP request must precede assertions.');
    return this.latestResponse;
  }
}
