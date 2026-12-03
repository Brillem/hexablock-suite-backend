import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import type { ISQLDatabaseClient } from '../../../src/adapters/persistence/sql/ISQLDatabaseClient.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import { HealthCheckDriver } from '../../../src/infrastructure/drivers/HealthCheckDriver.js';
import { createApp } from '../../../src/infrastructure/http/app.js';

export class PostgresIntegrationBuilder {
  constructor(private readonly databaseClient: ISQLDatabaseClient) {}

  buildHealthApp() {
    const useCase = new HealthCheckUseCase(new HealthCheckDriver(this.databaseClient));
    return createApp(new HealthController(useCase));
  }
}
