import type { HealthStatus } from '../../domain/health/HealthStatus.js';

export interface IHealthCheckPort {
  check(): Promise<HealthStatus>;
}
