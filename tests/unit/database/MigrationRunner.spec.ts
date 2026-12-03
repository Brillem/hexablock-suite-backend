import { describe, it } from 'vitest';
import { MigrationRunnerBuilder } from '../../support/builders/MigrationRunnerBuilder.js';

describe('MigrationRunner', () => {
  it('should_record_pending_migration_when_migrations_run', async () => {
    // Arrange
    const builder = new MigrationRunnerBuilder();

    // Act
    await builder.whenMigrationsRun();

    // Assert
    builder.thenInitialMigrationWasApplied().thenNoErrorOccurred();
  });

  it('should_execute_each_migration_once_when_runner_runs_repeatedly', async () => {
    // Arrange
    const builder = new MigrationRunnerBuilder();

    // Act
    await builder.whenMigrationsRun(2);

    // Assert
    builder
      .thenInitialMigrationWasApplied()
      .thenInitialMigrationWasExecutedOnce()
      .thenNoErrorOccurred();
  });

  it('should_skip_applied_migration_when_runner_starts', async () => {
    // Arrange
    const builder = new MigrationRunnerBuilder().givenInitialMigrationIsAlreadyApplied();

    // Act
    await builder.whenMigrationsRun();

    // Assert
    builder.thenNoMigrationWasExecuted().thenNoErrorOccurred();
  });
});
