import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { PostgresDatabaseClient } from '../../src/infrastructure/database/PostgresDatabaseClient.js';
import { MigrationRunner } from '../../src/infrastructure/database/MigrationRunner.js';
import { PostgresIntegrationBuilder } from '../support/builders/PostgresIntegrationBuilder.js';

describe('Auth endpoints with PostgreSQL 16', () => {
  let databaseClient: PostgresDatabaseClient | undefined;
  let builder: PostgresIntegrationBuilder | undefined;
  let app: ReturnType<PostgresIntegrationBuilder['buildAuthApp']>;
  let usernamesUsed: string[] = [];

  function uniqueUsername(): string {
    const username = `it_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
    usernamesUsed.push(username);
    return username;
  }

  beforeAll(async () => {
    const connectionUrl = process.env.DATABASE_URL;
    if (!connectionUrl) {
      throw new Error('DATABASE_URL must be set to run PostgreSQL integration tests.');
    }

    databaseClient = new PostgresDatabaseClient(connectionUrl);
    await databaseClient.connect();
    const versionRows = await databaseClient.query<{ server_version_num: string }>(
      'SELECT current_setting($1) AS server_version_num',
      ['server_version_num'],
    );
    const majorVersion = Math.floor(Number(versionRows[0]?.server_version_num) / 10000);
    if (majorVersion !== 16) {
      throw new Error(`Auth integration tests require PostgreSQL 16; found major version ${majorVersion}.`);
    }
    await new MigrationRunner(databaseClient).run();
    builder = new PostgresIntegrationBuilder(databaseClient);
    app = builder.buildAuthApp();
  });

  afterEach(async () => {
    const usernamesToClean = usernamesUsed;
    usernamesUsed = [];
    if (databaseClient && usernamesToClean.length > 0) {
      await databaseClient.query('DELETE FROM users WHERE username = ANY($1::text[])', [
        usernamesToClean,
      ]);
      const remainingRows = await databaseClient.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM users WHERE username = ANY($1::text[])',
        [usernamesToClean],
      );
      expect(remainingRows).toEqual([{ count: 0 }]);
    }
  });

  afterAll(async () => {
    await databaseClient?.disconnect();
  });

  it('should_register_player_and_return_verifiable_jwt_when_credentials_are_valid', async () => {
    // Arrange
    const username = uniqueUsername();

    // Act
    const response = await request(app)
      .post('/auth/register')
      .send({ username, password: 'Password_123' });

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({ id: expect.any(String), username });
    expect(builder?.verifyToken(response.body.token)).toEqual({
      userId: response.body.user.id,
      role: 'player',
    });
    const rows = await databaseClient?.query<{ password_hash: string; role: string }>(
      'SELECT password_hash, role FROM users WHERE username = $1',
      [username],
    );
    expect(rows?.[0]?.password_hash).not.toBe('Password_123');
    expect(rows?.[0]?.password_hash.startsWith('$2')).toBe(true);
    expect(rows?.[0]?.role).toBe('player');
  });

  it('should_return_conflict_when_registration_uses_existing_username', async () => {
    // Arrange
    const username = uniqueUsername();
    await request(app).post('/auth/register').send({ username, password: 'Password_123' });

    // Act
    const response = await request(app)
      .post('/auth/register')
      .send({ username, password: 'Password_123' });

    // Assert
    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'USERNAME_TAKEN',
      message: 'The username is already taken.',
    });
  });

  it('should_return_validation_details_when_username_is_invalid', async () => {
    // Arrange
    uniqueUsername();

    // Act
    const response = await request(app)
      .post('/auth/register')
      .send({ username: 'bad-name', password: 'Password_123' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'username', message: 'May contain only letters, numbers, and underscores.' },
    ]);
  });

  it('should_return_validation_details_when_password_is_invalid', async () => {
    // Arrange
    const username = uniqueUsername();

    // Act
    const response = await request(app)
      .post('/auth/register')
      .send({ username, password: 'short' });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'password', message: 'Must be between 8 and 72 characters.' },
    ]);
  });

  it('should_return_validation_details_when_credentials_are_missing_or_have_wrong_types', async () => {
    // Arrange
    uniqueUsername();

    // Act
    const response = await request(app).post('/auth/login').send({ username: 42 });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'username', message: 'Is required and must be a string.' },
      { field: 'password', message: 'Is required and must be a string.' },
    ]);
  });

  it('should_log_in_and_return_verifiable_jwt_when_credentials_are_valid', async () => {
    // Arrange
    const username = uniqueUsername();
    await request(app).post('/auth/register').send({ username, password: 'Password_123' });

    // Act
    const response = await request(app)
      .post('/auth/login')
      .send({ username, password: 'Password_123' });

    // Assert
    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({ id: expect.any(String), username });
    expect(builder?.verifyToken(response.body.token)).toEqual({
      userId: response.body.user.id,
      role: 'player',
    });
  });

  it('should_return_same_credentials_error_when_username_or_password_is_wrong', async () => {
    // Arrange
    const existingUsername = uniqueUsername();
    const unknownUsername = uniqueUsername();
    await request(app)
      .post('/auth/register')
      .send({ username: existingUsername, password: 'Password_123' });

    // Act
    const missingUserResponse = await request(app)
      .post('/auth/login')
      .send({ username: unknownUsername, password: 'Password_123' });
    const wrongPasswordResponse = await request(app)
      .post('/auth/login')
      .send({ username: existingUsername, password: 'Different_123' });

    // Assert
    for (const response of [missingUserResponse, wrongPasswordResponse]) {
      expect(response.status).toBe(401);
      expect(response.body.error).toEqual({
        code: 'INVALID_CREDENTIALS',
        message: 'Wrong username or password.',
      });
    }
  });
});
