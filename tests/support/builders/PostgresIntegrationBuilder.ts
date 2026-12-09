import 'dotenv/config';
import { expect } from 'vitest';
import request from 'supertest';
import { AuthController } from '../../../src/adapters/controllers/AuthController.js';
import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import type { AuthResponseDto } from '../../../src/adapters/dtos/AuthResponseDto.js';
import type { CredentialsDto } from '../../../src/adapters/dtos/CredentialsDto.js';
import { SQLUserRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLUserRepositoryAdapter.js';
import { LoggingCommandServiceDecorator } from '../../../src/application/aspects/LoggingCommandServiceDecorator.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import { LoginUseCase } from '../../../src/application/use-cases/LoginUseCase.js';
import { RegisterUserUseCase } from '../../../src/application/use-cases/RegisterUserUseCase.js';
import { HealthCheckDriver } from '../../../src/infrastructure/drivers/HealthCheckDriver.js';
import { MigrationRunner } from '../../../src/infrastructure/database/MigrationRunner.js';
import { PostgresDatabaseClient } from '../../../src/infrastructure/database/PostgresDatabaseClient.js';
import { createApp } from '../../../src/infrastructure/http/app.js';
import { BcryptPasswordHasher } from '../../../src/infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService.js';
import { JwtAuthMiddleware } from '../../../src/infrastructure/http/middleware/jwt-auth.js';
import { LevelController } from '../../../src/adapters/controllers/LevelController.js';
import { SQLLevelRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import { ListLevelsUseCase } from '../../../src/application/use-cases/ListLevelsUseCase.js';
import { GetLevelUseCase } from '../../../src/application/use-cases/GetLevelUseCase.js';
import { PutLevelUseCase } from '../../../src/application/use-cases/PutLevelUseCase.js';
import { FitLevelValidator } from '../../../src/domain/levels/FitLevelValidator.js';
import { SortLevelValidator } from '../../../src/domain/levels/SortLevelValidator.js';
import { AuthorizationCommandServiceDecorator } from '../../../src/application/aspects/AuthorizationCommandServiceDecorator.js';
import { LevelMother } from '../mothers/LevelMother.js';
import type { UserRole } from '../../../src/domain/shared/UserRole.js';
import type { LevelRequestDto } from '../../../src/adapters/dtos/LevelRequestDto.js';
import type { FitLevelConfig } from '../../../src/domain/levels/FitLevelConfig.js';
import type { SortLevelConfig } from '../../../src/domain/levels/SortLevelConfig.js';

interface HttpResponse {
  status: number;
  body: unknown;
}

interface UserRoleColumnRow {
  column_name: string;
  data_type: string;
  is_nullable: string;
}

type LevelConfig = FitLevelConfig | SortLevelConfig;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAuthResponseDto(value: unknown): value is AuthResponseDto {
  if (!isRecord(value) || typeof value.token !== 'string' || !isRecord(value.user)) {
    return false;
  }
  return typeof value.user.id === 'string' && typeof value.user.username === 'string';
}

export class PostgresIntegrationBuilder {
  private readonly tokenService = new JwtTokenService(
    'integration-test-secret-with-at-least-32-characters',
  );
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
  };
  private readonly trackedUsernames = new Set<string>();
  private readonly trackedLevels = new Map<string, { gameId: string; levelId: number }>();
  private readonly authApp: ReturnType<typeof createApp>;
  private actualDatabaseRows: Array<{ value: number }> | undefined;
  private actualMigrationRows: Array<{ count: number }> | undefined;
  private actualTables: string[] | undefined;
  private actualUsersRoleColumn: UserRoleColumnRow[] | undefined;
  private actualHealthResponse: HttpResponse | undefined;
  private actualAuthResponse: HttpResponse | undefined;
  private actualLevelResponse: HttpResponse | undefined;
  private pendingLevelPayload: LevelRequestDto | undefined;
  private levelPathOverride: { gameId: string; levelId: number } | undefined;
  private latestPreparedUpdatedAt: string | undefined;
  private expectedOrderedLevelIds: number[] = [];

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
    const levelRepository = new SQLLevelRepositoryAdapter(databaseClient);
    const listLevelsService = new LoggingCommandServiceDecorator(
      new ListLevelsUseCase(levelRepository),
      this.logger,
      'ListLevels',
    );
    const getLevelService = new LoggingCommandServiceDecorator(
      new GetLevelUseCase(levelRepository),
      this.logger,
      'GetLevel',
    );
    const putLevelService = new LoggingCommandServiceDecorator(
      new AuthorizationCommandServiceDecorator(
        new PutLevelUseCase<LevelConfig>(levelRepository, [
          new FitLevelValidator(),
          new SortLevelValidator(),
        ]),
        ['admin'],
      ),
      this.logger,
      'PutLevel',
    );
    this.authApp = createApp(
      new HealthController(healthService),
      this.logger,
      new AuthController(registerService, loginService),
      new LevelController(listLevelsService, getLevelService, putLevelService),
      new JwtAuthMiddleware(this.tokenService),
    );
  }

  static async create(): Promise<PostgresIntegrationBuilder> {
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
        throw new Error(
          `Integration tests require PostgreSQL 16; found major version ${majorVersion}.`,
        );
      }
      await new MigrationRunner(databaseClient).run();
    } catch (error) {
      await databaseClient.disconnect();
      throw error;
    }

    return new PostgresIntegrationBuilder(databaseClient);
  }

  async close(): Promise<void> {
    await this.databaseClient.disconnect();
  }

  async whenQueryingDatabase(): Promise<this> {
    this.actualDatabaseRows = await this.databaseClient.query<{ value: number }>(
      'SELECT 1 AS value',
    );
    return this;
  }

  thenDatabaseQueryReturnsOne(): this {
    expect(this.actualDatabaseRows).toEqual([{ value: 1 }]);
    return this;
  }

  async whenMigrationsRunRepeatedly(): Promise<this> {
    const runner = new MigrationRunner(this.databaseClient);
    await runner.run();
    await runner.run();
    this.actualMigrationRows = await this.databaseClient.query<{ count: number }>(
      'SELECT COUNT(*)::int AS count FROM schema_migrations WHERE version = $1',
      ['001_initial_schema.sql'],
    );
    return this;
  }

  thenMigrationIsRecordedOnce(): this {
    expect(this.actualMigrationRows).toEqual([{ count: 1 }]);
    return this;
  }

  async whenCheckingInitialTables(): Promise<this> {
    const rows = await this.databaseClient.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = ANY($1::text[])`,
      [['users', 'levels', 'score_progress', 'level_progress']],
    );
    this.actualTables = rows.map((row) => row.table_name).sort();
    return this;
  }

  thenTablesExist(): this {
    expect(this.actualTables).toEqual([
      'level_progress',
      'levels',
      'score_progress',
      'users',
    ]);
    return this;
  }

  async whenCheckingUsersRoleColumn(): Promise<this> {
    this.actualUsersRoleColumn = await this.databaseClient.query<UserRoleColumnRow>(
      `SELECT column_name, data_type, is_nullable
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'users'
         AND column_name = 'role'`,
    );
    return this;
  }

  thenUsersRoleColumnExists(): this {
    expect(this.actualUsersRoleColumn).toEqual([
      { column_name: 'role', data_type: 'text', is_nullable: 'NO' },
    ]);
    return this;
  }

  async whenHealthEndpointIsRequested(): Promise<this> {
    this.actualHealthResponse = await request(this.buildHealthApp()).get('/health');
    return this;
  }

  thenHealthRespondsOk(): this {
    expect(this.actualHealthResponse?.status).toBe(200);
    expect(this.actualHealthResponse?.body).toEqual({ status: 'ok' });
    return this;
  }

  async givenRegisteredPlayer(credentials: CredentialsDto): Promise<this> {
    await this.whenRegistering(credentials);
    this.thenResponseStatusIs(201);
    return this;
  }

  async whenRegistering(credentials: object): Promise<this> {
    this.trackUsernameFrom(credentials);
    this.actualAuthResponse = await request(this.authApp)
      .post('/auth/register')
      .send(credentials);
    return this;
  }

  async whenLoggingIn(credentials: object): Promise<this> {
    this.trackUsernameFrom(credentials);
    this.actualAuthResponse = await request(this.authApp)
      .post('/auth/login')
      .send(credentials);
    return this;
  }

  thenResponseStatusIs(status: number): this {
    expect(this.requireAuthResponse().status).toBe(status);
    return this;
  }

  thenResponseErrorMatches(status: number, code: string, message: string): this {
    const response = this.requireAuthResponse();
    expect(response.status).toBe(status);
    expect(response.body).toEqual({ error: { code, message } });
    return this;
  }

  thenValidationDetailsAre(details: Array<{ field: string; message: string }>): this {
    const response = this.requireAuthResponse();
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request is not valid.',
        details,
      },
    });
    return this;
  }

  thenAuthResponseHasVerifiableJwt(username: string): this {
    const response = this.requireAuthResponse();
    if (!isAuthResponseDto(response.body)) {
      throw new Error('The auth response did not match AuthResponseDto.');
    }

    expect(response.body.user).toEqual({ id: expect.any(String), username });
    expect(this.tokenService.verify(response.body.token)).toEqual({
      userId: response.body.user.id,
      role: 'player',
    });
    return this;
  }

  async thenUserIsPersistedAsHashedPlayer(username: string, plainPassword: string): Promise<this> {
    const rows = await this.databaseClient.query<{ password_hash: string; role: string }>(
      'SELECT password_hash, role FROM users WHERE username = $1',
      [username],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.password_hash).not.toBe(plainPassword);
    expect(rows[0]?.password_hash.startsWith('$2')).toBe(true);
    expect(rows[0]?.role).toBe('player');
    return this;
  }

  async cleanup(): Promise<void> {
    const usernames = Array.from(this.trackedUsernames);
    this.trackedUsernames.clear();
    if (usernames.length === 0) {
      return;
    }

    await this.databaseClient.query('DELETE FROM users WHERE username = ANY($1::text[])', [
      usernames,
    ]);
    const remainingRows = await this.databaseClient.query<{ count: number }>(
      'SELECT COUNT(*)::int AS count FROM users WHERE username = ANY($1::text[])',
      [usernames],
    );
    expect(remainingRows).toEqual([{ count: 0 }]);
  }

  async cleanupLevels(): Promise<void> {
    const levels = Array.from(this.trackedLevels.values());
    if (levels.length === 0) {
      return;
    }
    const gameIds = levels.map(({ gameId }) => gameId);
    const levelIds = levels.map(({ levelId }) => levelId);
    await this.databaseClient.query(
      `DELETE FROM levels
       WHERE (game_id, level_id) IN (
         SELECT * FROM unnest($1::text[], $2::integer[])
       )`,
      [gameIds, levelIds],
    );
    const remainingRows = await this.databaseClient.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM levels
       WHERE (game_id, level_id) IN (
         SELECT * FROM unnest($1::text[], $2::integer[])
       )`,
      [gameIds, levelIds],
    );
    expect(remainingRows).toEqual([{ count: 0 }]);
    this.trackedLevels.clear();
  }

  givenFitLevelPayload(order = 1): this {
    this.pendingLevelPayload = LevelMother.fitRequest({ order });
    this.levelPathOverride = undefined;
    return this;
  }

  givenSortLevelPayload(order = 1): this {
    this.pendingLevelPayload = LevelMother.sortRequest({ order });
    this.levelPathOverride = undefined;
    return this;
  }

  givenFitLevelPayloadWithInvalidThresholds(): this {
    const payload = LevelMother.fitRequest();
    this.pendingLevelPayload = {
      ...payload,
      fit: { ...payload.fit, scoring: { ...payload.fit.scoring, maxMoves: [3, 3, 8] } },
    };
    return this;
  }

  givenFitLevelPayloadWithInvalidSchemaVersion(): this {
    const payload = LevelMother.fitRequest();
    this.pendingLevelPayload = { ...payload, schemaVersion: 2 as 1 };
    return this;
  }

  givenSortLevelPayloadWithInvalidColor(color = 'RED'): this {
    const payload = LevelMother.sortRequest();
    this.pendingLevelPayload = {
      ...payload,
      sort: { ...payload.sort, colors: [color as (typeof payload.sort.colors)[number], 'blue'] },
    };
    return this;
  }

  givenMismatchedPathLevelId(): this {
    const payload = this.requirePendingLevelPayload();
    this.levelPathOverride = { gameId: payload.gameId, levelId: payload.levelId + 1 };
    return this;
  }

  givenMismatchedPathGameId(): this {
    const payload = this.requirePendingLevelPayload();
    this.levelPathOverride = {
      gameId: payload.gameId === 'fit' ? 'sort' : 'fit',
      levelId: payload.levelId,
    };
    return this;
  }

  async givenLevelIsCreated(): Promise<this> {
    await this.whenPuttingPreparedLevel('admin');
    this.thenLevelResponseStatusIs(201);
    return this;
  }

  async givenFitLevelForReplacement(): Promise<this> {
    const payload = LevelMother.fitRequest({ order: 1 });
    await this.whenPuttingLevel(payload, 'admin');
    this.thenLevelResponseStatusIs(201);
    this.pendingLevelPayload = { ...payload, order: 2 };
    return this;
  }

  async givenLevelsForOrderedList(): Promise<this> {
    const payloads = [
      LevelMother.fitRequest({ order: 3 }),
      LevelMother.fitRequest({ order: 1 }),
      LevelMother.fitRequest({ order: 2 }),
    ];
    this.expectedOrderedLevelIds = payloads
      .slice()
      .sort((left, right) => left.order - right.order)
      .map(({ levelId }) => levelId);
    for (const payload of payloads) {
      await this.whenPuttingLevel(payload, 'admin');
      this.thenLevelResponseStatusIs(201);
    }
    return this;
  }

  async whenPuttingPreparedLevel(role?: UserRole): Promise<this> {
    const payload = this.requirePendingLevelPayload();
    return this.whenPuttingLevel(payload, role, this.levelPathOverride);
  }

  async whenPuttingLevel(
    payload: object,
    role?: UserRole,
    pathOverride?: { gameId: string; levelId: number },
  ): Promise<this> {
    const path = pathOverride ?? this.pathFromPayload(payload);
    let testRequest = request(this.authApp).put(`/levels/${path.gameId}/${path.levelId}`);
    if (role !== undefined) {
      const token = this.tokenService.sign({
        userId: `${role}-integration-user`,
        role,
      });
      testRequest = testRequest.set('authorization', `Bearer ${token}`);
    }
    this.actualLevelResponse = await testRequest.send(payload);
    if (this.actualLevelResponse.status === 200 || this.actualLevelResponse.status === 201) {
      this.trackedLevels.set(`${path.gameId}:${path.levelId}`, path);
      if (isRecord(this.actualLevelResponse.body)
        && typeof this.actualLevelResponse.body.updatedAt === 'string') {
        this.latestPreparedUpdatedAt = this.actualLevelResponse.body.updatedAt;
      }
    }
    return this;
  }

  async whenListingLevels(gameId: string, updatedSince?: string): Promise<this> {
    const url = updatedSince === undefined
      ? `/levels/${gameId}`
      : `/levels/${gameId}?updatedSince=${encodeURIComponent(updatedSince)}`;
    this.actualLevelResponse = await request(this.authApp).get(url);
    return this;
  }

  async whenGettingLevel(gameId: string, levelId: number): Promise<this> {
    this.actualLevelResponse = await request(this.authApp).get(`/levels/${gameId}/${levelId}`);
    return this;
  }

  async whenGettingPreparedLevel(): Promise<this> {
    const payload = this.requirePendingLevelPayload();
    return this.whenGettingLevel(payload.gameId, payload.levelId);
  }

  async whenGettingMissingLevel(): Promise<this> {
    return this.whenGettingLevel('fit', LevelMother.uniqueLevelId());
  }

  async whenGettingInvalidLevelId(): Promise<this> {
    this.actualLevelResponse = await request(this.authApp).get('/levels/fit/0');
    return this;
  }

  async whenGettingInvalidGameId(): Promise<this> {
    this.actualLevelResponse = await request(this.authApp).get('/levels/invalid/1');
    return this;
  }

  async whenListingPreparedFitLevels(): Promise<this> {
    return this.whenListingLevels('fit');
  }

  async whenListingAfterLastPreparedWrite(): Promise<this> {
    if (!this.latestPreparedUpdatedAt) {
      throw new Error('A successful level write is required before updatedSince can be tested.');
    }
    return this.whenListingLevels('fit', this.latestPreparedUpdatedAt);
  }

  thenLevelResponseStatusIs(status: number): this {
    expect(this.requireLevelResponse().status).toBe(status);
    return this;
  }

  thenLevelValidationDetailsAre(details: Array<{ field: string; message: string }>): this {
    const response = this.requireLevelResponse();
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request is not valid.',
        details,
      },
    });
    return this;
  }

  thenLevelErrorMatches(status: number, code: string): this {
    const response = this.requireLevelResponse();
    expect(response.status).toBe(status);
    expect(response.body).toMatchObject({ error: { code } });
    return this;
  }

  thenLevelResponseMatchesPayload(payload: LevelRequestDto): this {
    const response = this.requireLevelResponse();
    expect(response.body).toMatchObject({
      schemaVersion: 1,
      gameId: payload.gameId,
      levelId: payload.levelId,
      order: payload.order,
      updatedAt: expect.any(String),
    });
    if (!isRecord(response.body) || typeof response.body.updatedAt !== 'string') {
      throw new Error('The stored level response must contain updatedAt.');
    }
    expect(new Date(response.body.updatedAt).getTime()).not.toBeNaN();
    return this;
  }

  thenPreparedLevelResponseMatchesPayload(): this {
    return this.thenLevelResponseMatchesPayload(this.requirePendingLevelPayload());
  }

  thenPreparedLevelResponseIncludesConfig(): this {
    const payload = this.requirePendingLevelPayload();
    if (payload.gameId === 'fit') {
      expect(this.requireLevelResponse().body).toMatchObject({ fit: payload.fit });
    } else {
      expect(this.requireLevelResponse().body).toMatchObject({ sort: payload.sort });
    }
    return this;
  }

  thenLevelListHasIdsInOrder(...levelIds: number[]): this {
    const body = this.requireLevelResponse().body;
    expect(Array.isArray(body)).toBe(true);
    if (!Array.isArray(body)) {
      throw new Error('The levels response must be an array.');
    }
    expect(body.map((level: { levelId: number }) => level.levelId)).toEqual(levelIds);
    return this;
  }

  thenPreparedLevelsAreOrdered(): this {
    return this.thenLevelListHasIdsInOrder(...this.expectedOrderedLevelIds);
  }

  thenLevelListIsEmpty(): this {
    expect(this.requireLevelResponse().body).toEqual([]);
    return this;
  }

  thenLevelResponseContainsLevelId(levelId: number): this {
    expect(this.requireLevelResponse().body).toMatchObject({ levelId });
    return this;
  }

  private buildHealthApp() {
    const healthService = new HealthCheckUseCase(new HealthCheckDriver(this.databaseClient));
    return createApp(new HealthController(healthService), this.logger);
  }

  private trackUsernameFrom(credentials: unknown): void {
    if (isRecord(credentials) && typeof credentials.username === 'string') {
      this.trackedUsernames.add(credentials.username);
    }
  }

  private requireAuthResponse(): HttpResponse {
    if (!this.actualAuthResponse) {
      throw new Error('An auth endpoint must be requested before asserting its response.');
    }
    return this.actualAuthResponse;
  }

  private requireLevelResponse(): HttpResponse {
    if (!this.actualLevelResponse) {
      throw new Error('A level endpoint must be requested before asserting its response.');
    }
    return this.actualLevelResponse;
  }

  private requirePendingLevelPayload(): LevelRequestDto {
    if (!this.pendingLevelPayload) {
      throw new Error('A level payload must be prepared before the request.');
    }
    return this.pendingLevelPayload;
  }

  private pathFromPayload(payload: object): { gameId: string; levelId: number } {
    if (!isRecord(payload) || typeof payload.gameId !== 'string' || typeof payload.levelId !== 'number') {
      throw new Error('The level request payload must have gameId and levelId path values.');
    }
    return { gameId: payload.gameId, levelId: payload.levelId };
  }
}
