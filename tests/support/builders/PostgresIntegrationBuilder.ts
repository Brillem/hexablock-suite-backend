import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import type { ISQLDatabaseClient } from '../../../src/adapters/persistence/sql/ISQLDatabaseClient.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import { HealthCheckDriver } from '../../../src/infrastructure/drivers/HealthCheckDriver.js';
import { createApp } from '../../../src/infrastructure/http/app.js';
import { SQLUserRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLUserRepositoryAdapter.js';
import { RegisterUserUseCase } from '../../../src/application/use-cases/RegisterUserUseCase.js';
import { LoginUseCase } from '../../../src/application/use-cases/LoginUseCase.js';
import { AuthController } from '../../../src/adapters/controllers/AuthController.js';
import { LoggingCommandServiceDecorator } from '../../../src/application/aspects/LoggingCommandServiceDecorator.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { BcryptPasswordHasher } from '../../../src/infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService.js';

export class PostgresIntegrationBuilder {
  private readonly tokenService = new JwtTokenService(
    'integration-test-secret-with-at-least-32-characters',
  );
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    error: () => undefined,
  };

  constructor(private readonly databaseClient: ISQLDatabaseClient) {}

  buildHealthApp() {
    const useCase = new HealthCheckUseCase(new HealthCheckDriver(this.databaseClient));
    return createApp(new HealthController(useCase));
  }

  buildAuthApp() {
    const userRepository = new SQLUserRepositoryAdapter(this.databaseClient);
    const passwordHasher = new BcryptPasswordHasher(4);
    const registerService = new LoggingCommandServiceDecorator(
      new RegisterUserUseCase(userRepository, passwordHasher, this.tokenService),
      this.logger,
    );
    const loginService = new LoggingCommandServiceDecorator(
      new LoginUseCase(userRepository, passwordHasher, this.tokenService),
      this.logger,
    );
    const healthService = new HealthCheckUseCase(new HealthCheckDriver(this.databaseClient));
    return createApp(
      new HealthController(healthService),
      this.logger,
      new AuthController(registerService, loginService),
    );
  }

  verifyToken(token: string) {
    return this.tokenService.verify(token);
  }
}
