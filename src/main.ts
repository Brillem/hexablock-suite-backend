import { LoggingCommandServiceDecorator } from './application/aspects/LoggingCommandServiceDecorator.js';
import type { ICommandService } from './application/ports/ICommandService.js';
import type { HealthStatus } from './domain/health/HealthStatus.js';
import { HealthCheckUseCase } from './application/use-cases/HealthCheckUseCase.js';
import { HealthController } from './adapters/controllers/HealthController.js';
import { environment } from './infrastructure/config/env.js';
import { ConsoleLogger } from './infrastructure/drivers/ConsoleLogger.js';
import { StaticHealthCheckDriver } from './infrastructure/drivers/StaticHealthCheckDriver.js';
import { createApp } from './infrastructure/http/app.js';

const healthCheckUseCase = new HealthCheckUseCase(new StaticHealthCheckDriver());
const logger = new ConsoleLogger();
const healthCheckService: ICommandService<void, HealthStatus> =
  new LoggingCommandServiceDecorator(healthCheckUseCase, logger);
const app = createApp(new HealthController(healthCheckService), logger);

app.listen(environment.PORT, () => {
  console.info(`HexaBlock Suite API listening on port ${environment.PORT}.`);
});
