import type { ErrorRequestHandler } from 'express';
import type { ErrorResponseDto } from '../../../adapters/dtos/ErrorResponseDto.js';
import { DomainError } from '../../../domain/errors/DomainError.js';
import { EntryTypeMismatchError } from '../../../domain/errors/EntryTypeMismatchError.js';
import { ForbiddenError } from '../../../domain/errors/ForbiddenError.js';
import { InvalidCredentialsError } from '../../../domain/errors/InvalidCredentialsError.js';
import { LevelNotFoundError } from '../../../domain/errors/LevelNotFoundError.js';
import { UnauthorizedError } from '../../../domain/errors/UnauthorizedError.js';
import { UsernameTakenError } from '../../../domain/errors/UsernameTakenError.js';
import { ValidationError } from '../../../domain/errors/ValidationError.js';
import type { ILoggerPort } from '../../../application/ports/ILoggerPort.js';

function statusCodeFor(error: DomainError): number {
  if (error instanceof ValidationError) return 400;
  if (error instanceof UnauthorizedError || error instanceof InvalidCredentialsError) return 401;
  if (error instanceof ForbiddenError) return 403;
  if (error instanceof LevelNotFoundError) return 404;
  if (error instanceof UsernameTakenError) return 409;
  if (error instanceof EntryTypeMismatchError) return 422;
  return 500;
}

export function createErrorHandler(logger: ILoggerPort): ErrorRequestHandler {
  return (error, _request, response, next) => {
    logger.error('http.request.failed', { error });

    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof DomainError) {
      const body: ErrorResponseDto = {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      };
      response.status(statusCodeFor(error)).json(body);
      return;
    }

    const body: ErrorResponseDto = {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
      },
    };
    response.status(500).json(body);
  };
}
