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
import { SQLUserRepositoryAdapter } from './adapters/persistence/sql/SQLUserRepositoryAdapter.js';
import { RegisterUserUseCase } from './application/use-cases/RegisterUserUseCase.js';
import { LoginUseCase } from './application/use-cases/LoginUseCase.js';
import { AuthController } from './adapters/controllers/AuthController.js';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from './infrastructure/security/JwtTokenService.js';

async function startServer(): Promise<void> {
  const databaseClient = new PostgresDatabaseClient(environment.DATABASE_URL);
  await databaseClient.connect();

  const healthCheckUseCase = new HealthCheckUseCase(new HealthCheckDriver(databaseClient));
  const healthCheckService: ICommandService<void, HealthStatus> =
    new LoggingCommandServiceDecorator(healthCheckUseCase, new ConsoleLogger());
  const logger = new ConsoleLogger();
  const userRepository = new SQLUserRepositoryAdapter(databaseClient);
  const passwordHasher = new BcryptPasswordHasher(environment.BCRYPT_SALT_ROUNDS);
  const tokenService = new JwtTokenService(environment.JWT_SECRET);
  const registerService = new LoggingCommandServiceDecorator(
    new RegisterUserUseCase(userRepository, passwordHasher, tokenService),
    logger,
  );
  const loginService = new LoggingCommandServiceDecorator(
    new LoginUseCase(userRepository, passwordHasher, tokenService),
    logger,
  );
  const app = createApp(
    new HealthController(healthCheckService),
    logger,
    new AuthController(registerService, loginService),
  );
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
