import type { HealthStatus } from '../../domain/health/HealthStatus.js';
import type { IHealthCheckPort } from '../../application/ports/IHealthCheckPort.js';
import type { ISQLDatabaseClient } from '../../adapters/persistence/sql/ISQLDatabaseClient.js';

export class HealthCheckDriver implements IHealthCheckPort {
  constructor(private readonly databaseClient: ISQLDatabaseClient) {}

  async check(): Promise<HealthStatus> {
    await this.databaseClient.query('SELECT 1');
    return { status: 'ok' };
  }
}
