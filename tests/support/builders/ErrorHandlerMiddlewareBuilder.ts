import express from 'express';
import request from 'supertest';
import { expect } from 'vitest';
import type { Response } from 'supertest';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import type { DomainError } from '../../../src/domain/errors/DomainError.js';
import { DomainErrorMother } from '../mothers/DomainErrorMother.js';
import { createErrorHandler } from '../../../src/infrastructure/http/middleware/error-handler.js';

export class ErrorHandlerMiddlewareBuilder {
  private readonly loggedErrors: unknown[] = [];
  private readonly logger: ILoggerPort = {
    info: () => undefined,
    warn: () => undefined,
    error: (_message, context) => {
      this.loggedErrors.push(context?.error);
    },
  };
  private error: DomainError = DomainErrorMother.validation();
  private expectedStatus = 400;
  private actualResponse: Response | undefined;

  givenValidationError(): this {
    return this.givenError(DomainErrorMother.validation(), 400);
  }

  givenUnauthorizedError(): this {
    return this.givenError(DomainErrorMother.unauthorized(), 401);
  }

  givenInvalidCredentialsError(): this {
    return this.givenError(DomainErrorMother.invalidCredentials(), 401);
  }

  givenForbiddenError(): this {
    return this.givenError(DomainErrorMother.forbidden(), 403);
  }

  givenLevelNotFoundError(): this {
    return this.givenError(DomainErrorMother.levelNotFound(), 404);
  }

  givenUsernameTakenError(): this {
    return this.givenError(DomainErrorMother.usernameTaken(), 409);
  }

  givenEntryTypeMismatchError(): this {
    return this.givenError(DomainErrorMother.entryTypeMismatch(), 422);
  }

  async whenErrorIsRaised(): Promise<this> {
    const app = express();
    app.get('/error', () => {
      throw this.error;
    });
    app.use(createErrorHandler(this.logger));
    this.actualResponse = await request(app).get('/error');
    return this;
  }

  thenStatusAndErrorBodyMatch(): this {
    expect(this.actualResponse?.status).toBe(this.expectedStatus);
    expect(this.actualResponse?.body).toEqual({
      error: {
        code: this.error.code,
        message: this.error.message,
        ...(this.error.details === undefined ? {} : { details: this.error.details }),
      },
    });
    expect(this.loggedErrors).toContain(this.error);
    return this;
  }

  thenDetailsAreOmitted(): this {
    expect(this.actualResponse?.body.error).not.toHaveProperty('details');
    return this;
  }

  thenValidationDetailsAreIncluded(): this {
    expect(this.actualResponse?.body.error.details).toEqual([
      {
        field: 'fit.scoring.maxMoves',
        message: 'Must contain 3 increasing values.',
      },
    ]);
    return this;
  }

  private givenError(error: DomainError, status: number): this {
    this.error = error;
    this.expectedStatus = status;
    return this;
  }
}
