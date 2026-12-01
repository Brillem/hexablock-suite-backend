import type { HealthStatus } from '../../domain/health/HealthStatus.js';
import type { ICommandService } from '../../application/ports/ICommandService.js';
import type { HealthResponseDto } from '../dtos/HealthResponseDto.js';
import { HealthMapper } from '../mappers/HealthMapper.js';

export class HealthController {
  constructor(
    private readonly healthCheckService: ICommandService<void, HealthStatus>,
  ) {}

  async getHealth(): Promise<HealthResponseDto> {
    const status = await this.healthCheckService.execute(undefined);
    return HealthMapper.toResponse(status);
  }
}
