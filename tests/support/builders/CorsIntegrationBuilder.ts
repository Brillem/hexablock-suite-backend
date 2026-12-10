import { expect } from 'vitest';
import request from 'supertest';
import { HealthController } from '../../../src/adapters/controllers/HealthController.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { HealthCheckUseCase } from '../../../src/application/use-cases/HealthCheckUseCase.js';
import { createApp } from '../../../src/infrastructure/http/app.js';
import { HealthStatusMother } from '../mothers/HealthStatusMother.js';

interface CorsResponseSnapshot {
  readonly status: number;
  readonly headers: Record<string, string | string[] | undefined>;
}

export class CorsIntegrationBuilder {
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
  };
  private corsOrigin: string | readonly string[] = '*';
  private latestResponse: CorsResponseSnapshot | undefined;

  givenCorsOrigin(corsOrigin: string | readonly string[]): this {
    this.corsOrigin = corsOrigin;
    return this;
  }

  async whenSendingGetHealth(origin?: string): Promise<this> {
    let testRequest = request(this.buildApp()).get('/health');
    if (origin !== undefined) {
      testRequest = testRequest.set('Origin', origin);
    }
    const response = await testRequest;
    this.latestResponse = { status: response.status, headers: response.headers };
    return this;
  }

  async whenSendingPreflightOptions(
    path: string,
    origin: string,
    requestedMethod = 'PUT',
    requestedHeaders = 'Authorization, Content-Type',
  ): Promise<this> {
    const response = await request(this.buildApp())
      .options(path)
      .set('Origin', origin)
      .set('Access-Control-Request-Method', requestedMethod)
      .set('Access-Control-Request-Headers', requestedHeaders);
    this.latestResponse = { status: response.status, headers: response.headers };
    return this;
  }

  thenStatusIs(expectedStatus: number): this {
    expect(this.requireResponse().status).toBe(expectedStatus);
    return this;
  }

  thenAllowOriginHeaderIs(expectedOrigin: string): this {
    expect(this.requireResponse().headers['access-control-allow-origin']).toBe(expectedOrigin);
    return this;
  }

  thenAllowOriginHeaderIsAbsent(): this {
    expect(this.requireResponse().headers['access-control-allow-origin']).toBeUndefined();
    return this;
  }

  thenPreflightAllowsConfiguredMethodsAndHeaders(): this {
    const headers = this.requireResponse().headers;
    const allowMethods = String(headers['access-control-allow-methods'] ?? '');
    const allowHeaders = String(headers['access-control-allow-headers'] ?? '');

    expect(allowMethods).toContain('GET');
    expect(allowMethods).toContain('POST');
    expect(allowMethods).toContain('PUT');
    expect(allowMethods).toContain('DELETE');
    expect(allowMethods).toContain('OPTIONS');
    expect(allowHeaders).toContain('Content-Type');
    expect(allowHeaders).toContain('Authorization');
    return this;
  }

  private buildApp() {
    const healthUseCase = new HealthCheckUseCase({
      check: async () => HealthStatusMother.healthy(),
    });
    return createApp(
      new HealthController(healthUseCase),
      this.logger,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      this.corsOrigin,
    );
  }

  private requireResponse(): CorsResponseSnapshot {
    if (!this.latestResponse) {
      throw new Error('A CORS HTTP request must be sent before asserting its response.');
    }
    return this.latestResponse;
  }
}
