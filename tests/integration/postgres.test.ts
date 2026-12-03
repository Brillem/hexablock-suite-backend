import { afterAll, beforeAll, describe, it } from 'vitest';
import { PostgresIntegrationBuilder } from '../support/builders/PostgresIntegrationBuilder.js';

describe('PostgreSQL persistence', () => {
  let builder: PostgresIntegrationBuilder | undefined;

  function getBuilder(): PostgresIntegrationBuilder {
    if (!builder) {
      throw new Error('PostgreSQL integration setup did not initialize its builder.');
    }
    return builder;
  }

  beforeAll(async () => {
    builder = await PostgresIntegrationBuilder.create();
  });

  afterAll(async () => {
    await builder?.close();
  });

  it('should_query_postgresql_when_client_is_connected', async () => {
    // Arrange
    const postgres = getBuilder();

    // Act
    await postgres.whenQueryingDatabase();

    // Assert
    postgres.thenDatabaseQueryReturnsOne();
  });

  it('should_keep_migrations_idempotent_when_runner_executes_repeatedly', async () => {
    // Arrange
    const postgres = getBuilder();

    // Act
    await postgres.whenMigrationsRunRepeatedly();

    // Assert
    postgres.thenMigrationIsRecordedOnce();
  });

  it('should_create_all_initial_tables_when_migration_is_applied', async () => {
    // Arrange
    const postgres = getBuilder();

    // Act
    await postgres.whenCheckingInitialTables();

    // Assert
    postgres.thenTablesExist();
  });

  it('should_create_users_role_column_when_initial_migration_is_applied', async () => {
    // Arrange
    const postgres = getBuilder();

    // Act
    await postgres.whenCheckingUsersRoleColumn();

    // Assert
    postgres.thenUsersRoleColumnExists();
  });

  it('should_return_200_when_health_check_uses_live_database', async () => {
    // Arrange
    const postgres = getBuilder();

    // Act
    await postgres.whenHealthEndpointIsRequested();

    // Assert
    postgres.thenHealthRespondsOk();
  });
});
