import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MigrationRunner } from '../../src/infrastructure/database/MigrationRunner.js';
import { PostgresDatabaseClient } from '../../src/infrastructure/database/PostgresDatabaseClient.js';
import { PostgresIntegrationBuilder } from '../support/builders/PostgresIntegrationBuilder.js';

describe('PostgreSQL persistence', () => {
  let databaseClient: PostgresDatabaseClient | undefined;

  beforeAll(async () => {
    const connectionUrl = process.env.DATABASE_URL;
    if (!connectionUrl) {
      throw new Error('DATABASE_URL must be set to run PostgreSQL integration tests.');
    }

    databaseClient = new PostgresDatabaseClient(connectionUrl);
    await databaseClient.connect();
    await new MigrationRunner(databaseClient).run();
  });

  afterAll(async () => {
    await databaseClient?.disconnect();
  });

  it('should_query_postgresql_when_client_is_connected', async () => {
    // Arrange
    const client = databaseClient;
    if (!client) {
      throw new Error('PostgreSQL integration setup did not initialize the database client.');
    }

    // Act
    const rows = await client.query<{ value: number }>('SELECT 1 AS value');

    // Assert
    expect(rows).toEqual([{ value: 1 }]);
  });

  it('should_keep_migrations_idempotent_when_runner_executes_repeatedly', async () => {
    // Arrange
    const client = databaseClient;
    if (!client) {
      throw new Error('PostgreSQL integration setup did not initialize the database client.');
    }
    const runner = new MigrationRunner(client);

    // Act
    await runner.run();
    await runner.run();
    const rows = await client.query<{ count: number }>(
      'SELECT COUNT(*)::int AS count FROM schema_migrations WHERE version = $1',
      ['001_initial_schema.sql'],
    );

    // Assert
    expect(rows).toEqual([{ count: 1 }]);
  });

  it('should_create_all_initial_tables_when_migration_is_applied', async () => {
    // Arrange
    const client = databaseClient;
    if (!client) {
      throw new Error('PostgreSQL integration setup did not initialize the database client.');
    }

    // Act
    const rows = await client.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = ANY($1::text[])`,
      [['users', 'levels', 'score_progress', 'level_progress']],
    );

    // Assert
    expect(rows.map((row) => row.table_name).sort()).toEqual([
      'level_progress',
      'levels',
      'score_progress',
      'users',
    ]);
  });

  it('should_create_users_role_column_when_initial_migration_is_applied', async () => {
    // Arrange
    const client = databaseClient;
    if (!client) {
      throw new Error('PostgreSQL integration setup did not initialize the database client.');
    }

    // Act
    const rows = await client.query<{
      column_name: string;
      data_type: string;
      is_nullable: string;
    }>(
      `SELECT column_name, data_type, is_nullable
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'users'
         AND column_name = 'role'`,
    );

    // Assert
    expect(rows).toEqual([
      { column_name: 'role', data_type: 'text', is_nullable: 'NO' },
    ]);
  });

  it('should_return_200_when_health_check_uses_live_database', async () => {
    // Arrange
    const client = databaseClient;
    if (!client) {
      throw new Error('PostgreSQL integration setup did not initialize the database client.');
    }
    const app = new PostgresIntegrationBuilder(client).buildHealthApp();

    // Act
    const response = await request(app).get('/health');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
