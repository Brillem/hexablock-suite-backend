import { expect, vi } from 'vitest';
import request from 'supertest';
import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import type { HealthStatus } from '../../../src/domain/health/HealthStatus.js';
import { createApp } from '../../../src/infrastructure/http/app.js';
import type { IHealthCheckPort } from '../../../src/application/ports/IHealthCheckPort.js';
import { HealthStatusMother } from '../mothers/HealthStatusMother.js';

export class HealthCheckBuilder {
  private readonly check = vi.fn<() => Promise<HealthStatus>>();
  private actualResult: HealthStatus | undefined;
  private expectedStatus: HealthStatus | undefined;
  private actualNotFoundResponse: { status: number; body: unknown } | undefined;

  givenHealthyStatus(): this {
    const status = HealthStatusMother.healthy();
    this.expectedStatus = status;
    this.check.mockResolvedValue(status);
    return this;
  }

  buildUseCase(): HealthCheckUseCase {
    const port: IHealthCheckPort = { check: this.check };
    return new HealthCheckUseCase(port);
  }

  buildApp() {
    const controller = new HealthController(this.buildUseCase());
    return createApp(controller);
  }

  async whenUseCaseExecutes(): Promise<HealthStatus> {
    this.actualResult = await this.buildUseCase().execute(undefined);
    return this.actualResult;
  }

  thenReturnsHealthyStatus(): this {
    expect(this.actualResult).toEqual(this.expectedStatus);
    return this;
  }

  thenPortWasChecked(): this {
    expect(this.check).toHaveBeenCalledOnce();
    return this;
  }

  async whenRequestingMissingRoute(): Promise<this> {
    this.actualNotFoundResponse = await request(this.buildApp()).get('/missing');
    return this;
  }

  thenNotFoundErrorIsReturned(): this {
    expect(this.actualNotFoundResponse?.status).toBe(404);
    expect(this.actualNotFoundResponse?.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.',
      },
    });
    return this;
  }
}
