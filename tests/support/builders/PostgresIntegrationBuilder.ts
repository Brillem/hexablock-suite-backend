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

interface HttpResponse {
  status: number;
  body: unknown;
}

interface UserRoleColumnRow {
  column_name: string;
  data_type: string;
  is_nullable: string;
}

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
    error: () => undefined,
  };
  private readonly trackedUsernames = new Set<string>();
  private readonly authApp: ReturnType<typeof createApp>;
  private actualDatabaseRows: Array<{ value: number }> | undefined;
  private actualMigrationRows: Array<{ count: number }> | undefined;
  private actualTables: string[] | undefined;
  private actualUsersRoleColumn: UserRoleColumnRow[] | undefined;
  private actualHealthResponse: HttpResponse | undefined;
  private actualAuthResponse: HttpResponse | undefined;

  private constructor(private readonly databaseClient: PostgresDatabaseClient) {
    const userRepository = new SQLUserRepositoryAdapter(databaseClient);
    const passwordHasher = new BcryptPasswordHasher(4);
    const registerService = new LoggingCommandServiceDecorator(
      new RegisterUserUseCase(userRepository, passwordHasher, this.tokenService),
      this.logger,
    );
    const loginService = new LoggingCommandServiceDecorator(
      new LoginUseCase(userRepository, passwordHasher, this.tokenService),
      this.logger,
    );
    const healthService = new HealthCheckUseCase(new HealthCheckDriver(databaseClient));
    this.authApp = createApp(
      new HealthController(healthService),
      this.logger,
      new AuthController(registerService, loginService),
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
}
