import { LoggingCommandServiceDecorator } from './application/aspects/LoggingCommandServiceDecorator.js';
import type { ICommandService } from './application/ports/ICommandService.js';
import type { HealthStatus } from './domain/health/HealthStatus.js';
import { HealthCheckUseCase } from './application/use-cases/HealthCheckUseCase.js';
import { HealthController } from './adapters/controllers/HealthController.js';
import { environment } from './infrastructure/config/env.js';
import { PostgresDatabaseClient } from './infrastructure/database/PostgresDatabaseClient.js';
import { ConsoleLogger } from './infrastructure/drivers/ConsoleLogger.js';
import { HealthCheckDriver } from './infrastructure/drivers/HealthCheckDriver.js';
import { createApp } from './infrastructure/http/app.js';

async function startServer(): Promise<void> {
  const databaseClient = new PostgresDatabaseClient(environment.DATABASE_URL);
  await databaseClient.connect();

  const healthCheckUseCase = new HealthCheckUseCase(new HealthCheckDriver(databaseClient));
  const healthCheckService: ICommandService<void, HealthStatus> =
    new LoggingCommandServiceDecorator(healthCheckUseCase, new ConsoleLogger());
  const app = createApp(new HealthController(healthCheckService));
  const server = app.listen(environment.PORT, '0.0.0.0', () => {
    console.info(`HexaBlock Suite API listening on port ${environment.PORT}.`);
  });

  let isShuttingDown = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.info(`Received ${signal}; shutting down HTTP server and database pool.`);
    server.close((error) => {
      if (error) {
        console.error('Failed to close the HTTP server cleanly.', error);
        process.exitCode = 1;
      }

      void databaseClient
        .disconnect()
        .then(() => {
          if (!error) {
            console.info('Database pool closed.');
          }
        })
        .catch((disconnectError: unknown) => {
          console.error('Failed to close the database pool cleanly.', disconnectError);
          process.exitCode = 1;
        });
    });
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

void startServer().catch((error: unknown) => {
  console.error('Failed to start the API server.', error);
  process.exitCode = 1;
});
