import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import request from 'supertest';
import { AuthController } from '../../../src/adapters/controllers/AuthController.js';
import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import { ProgressController } from '../../../src/adapters/controllers/ProgressController.js';
import { SQLProgressRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLProgressRepositoryAdapter.js';
import { SQLLevelRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import { SQLUserRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLUserRepositoryAdapter.js';
import { AuthorizationCommandServiceDecorator } from '../../../src/application/aspects/AuthorizationCommandServiceDecorator.js';
import { LoggingCommandServiceDecorator } from '../../../src/application/aspects/LoggingCommandServiceDecorator.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { GetAllProgressUseCase } from '../../../src/application/use-cases/GetAllProgressUseCase.js';
import { GetGameProgressUseCase } from '../../../src/application/use-cases/GetGameProgressUseCase.js';
import { LoginUseCase } from '../../../src/application/use-cases/LoginUseCase.js';
import { RegisterUserUseCase } from '../../../src/application/use-cases/RegisterUserUseCase.js';
import { SyncProgressUseCase } from '../../../src/application/use-cases/SyncProgressUseCase.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import { HealthCheckDriver } from '../../../src/infrastructure/drivers/HealthCheckDriver.js';
import { MigrationRunner } from '../../../src/infrastructure/database/MigrationRunner.js';
import { PostgresDatabaseClient } from '../../../src/infrastructure/database/PostgresDatabaseClient.js';
import { createApp } from '../../../src/infrastructure/http/app.js';
import { JwtAuthMiddleware } from '../../../src/infrastructure/http/middleware/jwt-auth.js';
import { BcryptPasswordHasher } from '../../../src/infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService.js';

interface ResponseSnapshot {
  readonly status: number;
  readonly body: unknown;
}

interface TrackedUser {
  readonly id: string;
  readonly username: string;
}

export class ProgressIntegrationBuilder {
  private readonly tokens = new Map<string, string>();
  private readonly trackedUsers = new Map<string, TrackedUser>();
  private readonly trackedLevels = new Map<string, { gameId: 'fit' | 'sort'; levelId: number }>();
  private readonly clockStart = new Date('2026-04-05T06:07:08.000Z');
  private clockTicks = 0;
  private latestResponse: ResponseSnapshot | undefined;
  private previousResponse: ResponseSnapshot | undefined;
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
  };
  private readonly tokenService = new JwtTokenService(
    'integration-test-secret-with-at-least-32-characters',
  );
  private readonly app: ReturnType<typeof createApp>;

  private constructor(private readonly databaseClient: PostgresDatabaseClient) {
    const userRepository = new SQLUserRepositoryAdapter(databaseClient);
    const passwordHasher = new BcryptPasswordHasher(4);
    const registerService = new LoggingCommandServiceDecorator(
      new RegisterUserUseCase(userRepository, passwordHasher, this.tokenService),
      this.logger,
      'RegisterUser',
    );
    const loginService = new LoggingCommandServiceDecorator(
      new LoginUseCase(userRepository, passwordHasher, this.tokenService),
      this.logger,
      'Login',
    );
    const healthService = new HealthCheckUseCase(new HealthCheckDriver(databaseClient));
    const progressRepository = new SQLProgressRepositoryAdapter(databaseClient);
    const levelRepository = new SQLLevelRepositoryAdapter(databaseClient);
    const progressController = new ProgressController(
      new LoggingCommandServiceDecorator(
        new AuthorizationCommandServiceDecorator(
          new GetAllProgressUseCase(progressRepository),
          ['player', 'admin'],
        ),
        this.logger,
        'GetAllProgress',
      ),
      new LoggingCommandServiceDecorator(
        new AuthorizationCommandServiceDecorator(
          new GetGameProgressUseCase(progressRepository),
          ['player', 'admin'],
        ),
        this.logger,
        'GetGameProgress',
      ),
      new LoggingCommandServiceDecorator(
        new AuthorizationCommandServiceDecorator(
          new SyncProgressUseCase(
            progressRepository,
            levelRepository,
            () => new Date(this.clockStart.getTime() + this.clockTicks++ * 1000),
          ),
          ['player', 'admin'],
        ),
        this.logger,
        'SyncProgress',
      ),
    );
    this.app = createApp(
      new HealthController(
        new LoggingCommandServiceDecorator(healthService, this.logger, 'HealthCheck'),
      ),
      this.logger,
      new AuthController(registerService, loginService),
      undefined,
      new JwtAuthMiddleware(this.tokenService),
      progressController,
    );
  }

  static async create(): Promise<ProgressIntegrationBuilder> {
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
    return new ProgressIntegrationBuilder(databaseClient);
  }

  async close(): Promise<void> {
    await this.databaseClient.disconnect();
  }

  async givenUser(alias: string): Promise<this> {
    const username = `p${randomUUID().replace(/-/g, '').slice(0, 18)}`;
    const response = await request(this.app)
      .post('/auth/register')
      .send({ username, password: 'Progress-integration-password-1' });
    expect(response.status).toBe(201);
    this.tokens.set(alias, response.body.token as string);
    this.trackedUsers.set(alias, { id: response.body.user.id as string, username });
    return this;
  }

  async givenLevels(...levels: Array<{ gameId: 'fit' | 'sort'; levelId: number }>): Promise<this> {
    for (const level of levels) {
      const rows = await this.databaseClient.query<{ level_id: number }>(
        `INSERT INTO levels (game_id, level_id, level_order, board, config, updated_at)
         VALUES ($1, $2, $2, '{}'::jsonb, '{}'::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (game_id, level_id) DO NOTHING
         RETURNING level_id`,
        [level.gameId, level.levelId],
      );
      if (rows.length > 0) {
        this.trackedLevels.set(`${level.gameId}:${level.levelId}`, level);
      }
    }
    return this;
  }

  async whenGettingAll(alias?: string): Promise<this> {
    let testRequest = request(this.app).get('/progress');
    const token = alias ? this.tokens.get(alias) : undefined;
    if (token) testRequest = testRequest.set('authorization', `Bearer ${token}`);
    return this.capture(await testRequest);
  }

  async whenGettingGame(gameId: string, alias?: string): Promise<this> {
    let testRequest = request(this.app).get(`/progress/${gameId}`);
    const token = alias ? this.tokens.get(alias) : undefined;
    if (token) testRequest = testRequest.set('authorization', `Bearer ${token}`);
    return this.capture(await testRequest);
  }

  async whenSyncing(gameId: string, entries: readonly unknown[], alias?: string): Promise<this> {
    let testRequest = request(this.app)
      .post(`/progress/${gameId}/entries`)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ entries }));
    const token = alias ? this.tokens.get(alias) : undefined;
    if (token) testRequest = testRequest.set('authorization', `Bearer ${token}`);
    return this.capture(await testRequest);
  }

  async whenSyncingBody(gameId: string, body: object, alias = 'first'): Promise<this> {
    let testRequest = request(this.app).post(`/progress/${gameId}/entries`).send(body);
    const token = this.tokens.get(alias);
    if (token) testRequest = testRequest.set('authorization', `Bearer ${token}`);
    return this.capture(await testRequest);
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

  thenLatestAchievedAtMatchesPrevious(): this {
    const currentBody = this.requireLatest().body as { achievedAt?: string; levels?: Array<{ achievedAt: string }> };
    const previousBody = this.previousResponse?.body as { achievedAt?: string; levels?: Array<{ achievedAt: string }> } | undefined;
    expect(previousBody).toBeDefined();
    if (currentBody.levels) {
      expect(currentBody.levels[0]?.achievedAt).toBe(previousBody?.levels?.[0]?.achievedAt);
    } else {
      expect(currentBody.achievedAt).toBe(previousBody?.achievedAt);
    }
    return this;
  }

  thenLatestProgressIs(expected: object): this {
    expect(this.requireLatest().body).toMatchObject(expected);
    return this;
  }

  async cleanup(): Promise<void> {
    const users = [...this.trackedUsers.values()];
    const userIds = users.map((user) => user.id);
    const usernames = users.map((user) => user.username);
    if (userIds.length > 0) {
      await this.databaseClient.query('DELETE FROM score_progress WHERE user_id = ANY($1::uuid[])', [userIds]);
      await this.databaseClient.query('DELETE FROM level_progress WHERE user_id = ANY($1::uuid[])', [userIds]);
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
    const levels = [...this.trackedLevels.values()];
    if (levels.length > 0) {
      const gameIds = levels.map((level) => level.gameId);
      const levelIds = levels.map((level) => level.levelId);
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
      const levelCount = await this.databaseClient.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM levels
         WHERE (game_id, level_id) IN (SELECT * FROM unnest($1::text[], $2::integer[]))`,
        [gameIds, levelIds],
      );
      const levelProgressCount = await this.databaseClient.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM level_progress
         WHERE (game_id, level_id) IN (SELECT * FROM unnest($1::text[], $2::integer[]))`,
        [gameIds, levelIds],
      );
      expect(levelCount[0]?.count).toBe(0);
      expect(levelProgressCount[0]?.count).toBe(0);
    }
    if (usernames.length > 0) {
      await this.databaseClient.query('DELETE FROM users WHERE username = ANY($1::text[])', [usernames]);
      const userCount = await this.databaseClient.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM users WHERE username = ANY($1::text[])',
        [usernames],
      );
      expect(userCount[0]?.count).toBe(0);
    }
    this.trackedUsers.clear();
    this.trackedLevels.clear();
    this.tokens.clear();
  }

  private async capture(response: { status: number; body: unknown }): Promise<this> {
    this.previousResponse = this.latestResponse;
    this.latestResponse = { status: response.status, body: response.body };
    return this;
  }

  private requireLatest(): ResponseSnapshot {
    if (!this.latestResponse) {
      throw new Error('A progress HTTP request must be made before asserting its response.');
    }
    return this.latestResponse;
  }
}
