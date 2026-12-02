import type { HealthStatus } from '../../domain/health/HealthStatus.js';
import type { HealthResponseDto } from '../dtos/HealthResponseDto.js';

export class HealthMapper {
  static toResponse(status: HealthStatus): HealthResponseDto {
    return { status: status.status };
  }
}
