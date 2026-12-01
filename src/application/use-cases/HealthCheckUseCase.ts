import type { HealthStatus } from '../../domain/health/HealthStatus.js';
import type { ICommandService } from '../ports/ICommandService.js';
import type { IHealthCheckPort } from '../ports/IHealthCheckPort.js';

export class HealthCheckUseCase implements ICommandService<void, HealthStatus> {
  constructor(private readonly healthCheckPort: IHealthCheckPort) {}

  execute(_command: void): Promise<HealthStatus> {
    return this.healthCheckPort.check();
  }
}
