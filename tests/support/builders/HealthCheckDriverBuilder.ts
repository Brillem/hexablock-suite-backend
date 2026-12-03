import { expect } from 'vitest';
import type { HealthStatus } from '../../../src/domain/health/HealthStatus.js';
import { HealthCheckDriver } from '../../../src/infrastructure/drivers/HealthCheckDriver.js';
import { FakeSQLDatabaseClient } from '../fakes/FakeSQLDatabaseClient.js';
import { HealthStatusMother } from '../mothers/HealthStatusMother.js';

export class HealthCheckDriverBuilder {
  private readonly databaseClient = new FakeSQLDatabaseClient();
  private actualStatus: HealthStatus | undefined;
  private actualError: unknown;

  givenDatabaseQueryRejects(error: unknown): this {
    this.databaseClient.givenQueryRejects(error);
    return this;
  }

  buildDriver(): HealthCheckDriver {
    return new HealthCheckDriver(this.databaseClient);
  }

  async whenHealthCheckRuns(): Promise<void> {
    try {
      this.actualStatus = await this.buildDriver().check();
    } catch (error) {
      this.actualError = error;
    }
  }

  thenDatabaseWasQueried(): this {
    expect(this.databaseClient.queries).toContainEqual({
      sql: 'SELECT 1',
      params: [],
    });
    return this;
  }

  thenReturnsHealthyStatus(): this {
    expect(this.actualStatus).toEqual(HealthStatusMother.healthy());
    return this;
  }

  thenPropagatesDatabaseError(error: unknown): this {
    expect(this.actualError).toBe(error);
    return this;
  }
}
