import type { HealthStatus } from '../../../src/domain/health/HealthStatus.js';

export class HealthStatusMother {
  static healthy(): HealthStatus {
    return { status: 'ok' };
  }
}
