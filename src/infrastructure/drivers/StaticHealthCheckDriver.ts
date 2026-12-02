import type { HealthStatus } from '../../domain/health/HealthStatus.js';
import type { IHealthCheckPort } from '../../application/ports/IHealthCheckPort.js';

export class StaticHealthCheckDriver implements IHealthCheckPort {
  async check(): Promise<HealthStatus> {
    return { status: 'ok' };
  }
}
