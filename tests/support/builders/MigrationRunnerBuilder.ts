import { expect } from 'vitest';
import { MigrationRunner } from '../../../src/infrastructure/database/MigrationRunner.js';
import { FakeSQLDatabaseClient } from '../fakes/FakeSQLDatabaseClient.js';
import { SQLMigrationMother } from '../mothers/SQLMigrationMother.js';

export class MigrationRunnerBuilder {
  private readonly databaseClient = new FakeSQLDatabaseClient();
  private actualError: unknown;

  buildRunner(): MigrationRunner {
    return new MigrationRunner(this.databaseClient);
  }

  givenEveryMigrationIsAlreadyApplied(): this {
    for (const version of SQLMigrationMother.allVersions()) {
      this.databaseClient.givenMigrationIsApplied(version);
    }
    return this;
  }

  async whenMigrationsRun(times = 1): Promise<void> {
    try {
      for (let run = 0; run < times; run += 1) {
        await this.buildRunner().run();
      }
    } catch (error) {
      this.actualError = error;
    }
  }

  thenInitialMigrationWasApplied(): this {
    expect(
      this.databaseClient.hasAppliedMigration(SQLMigrationMother.initialSchemaVersion()),
    ).toBe(true);
    return this;
  }

  thenEveryMigrationWasApplied(): this {
    for (const version of SQLMigrationMother.allVersions()) {
      expect(this.databaseClient.hasAppliedMigration(version)).toBe(true);
    }
    return this;
  }

  thenEachMigrationWasExecutedOnce(): this {
    expect(this.databaseClient.migrationSqlQueries).toHaveLength(SQLMigrationMother.allVersions().length);
    return this;
  }

  thenNoMigrationWasExecuted(): this {
    expect(this.databaseClient.migrationSqlQueries).toHaveLength(0);
    return this;
  }

  thenNoErrorOccurred(): this {
    expect(this.actualError).toBeUndefined();
    return this;
  }
}
