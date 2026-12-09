import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { expect } from 'vitest';
import type { Response } from 'supertest';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { AuthPrincipalMother } from '../mothers/AuthPrincipalMother.js';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService.js';
import { JwtAuthMiddleware } from '../../../src/infrastructure/http/middleware/jwt-auth.js';
import { createErrorHandler } from '../../../src/infrastructure/http/middleware/error-handler.js';

export class JwtAuthMiddlewareBuilder {
  private readonly secret = 'in-memory-test-secret-with-at-least-32-characters';
  private readonly tokenService = new JwtTokenService(this.secret);
  private readonly principal = AuthPrincipalMother.player();
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
  };
  private authorization: string | undefined;
  private actualResponse: Response | undefined;

  givenNoAuthorizationHeader(): this {
    this.authorization = undefined;
    return this;
  }

  givenValidBearerToken(): this {
    this.authorization = `Bearer ${this.tokenService.sign(this.principal)}`;
    return this;
  }

  givenInvalidBearerToken(): this {
    this.authorization = 'Bearer invalid-token';
    return this;
  }

  givenExpiredBearerToken(): this {
    this.authorization = `Bearer ${this.createExpiredToken()}`;
    return this;
  }

  givenNonBearerAuthorization(): this {
    this.authorization = 'Basic credentials';
    return this;
  }

  async whenProtectedRouteIsRequested(): Promise<this> {
    const app = express();
    const middleware = new JwtAuthMiddleware(this.tokenService);
    app.get('/protected', middleware.extractPrincipal, (request, response) => {
      response.status(200).json({ authPrincipal: request.authPrincipal });
    });
    app.use(createErrorHandler(this.logger));

    let pending = request(app).get('/protected');
    if (this.authorization !== undefined) {
      pending = pending.set('Authorization', this.authorization);
    }
    this.actualResponse = await pending;
    return this;
  }

  async whenPublicRouteIsRequested(): Promise<this> {
    const app = express();
    app.get('/public', (_request, response) => response.status(200).json({ status: 'ok' }));
    app.use(createErrorHandler(this.logger));
    this.actualResponse = await request(app).get('/public');
    return this;
  }

  thenRequestContinuedWithoutPrincipal(): this {
    expect(this.actualResponse?.status).toBe(200);
    expect(this.actualResponse?.body).toEqual({ authPrincipal: null });
    return this;
  }

  thenPrincipalWasAttached(): this {
    expect(this.actualResponse?.status).toBe(200);
    expect(this.actualResponse?.body).toEqual({ authPrincipal: this.principal });
    return this;
  }

  thenUnauthorizedResponseWasDelegated(): this {
    expect(this.actualResponse?.status).toBe(401);
    expect(this.actualResponse?.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: 'A valid token is required.',
      },
    });
    return this;
  }

  thenPublicRouteRemainsAvailable(): this {
    expect(this.actualResponse?.status).toBe(200);
    expect(this.actualResponse?.body).toEqual({ status: 'ok' });
    return this;
  }

  private createExpiredToken(): string {
    return jwt.sign({ role: this.principal.role }, this.secret, {
      subject: this.principal.userId,
      expiresIn: -1,
    });
  }
}
