import { Router, type NextFunction, type Request, type Response } from 'express';
import type { AuthController } from '../../../adapters/controllers/AuthController.js';
import type { CredentialsDto } from '../../../adapters/dtos/CredentialsDto.js';
import { ValidationError } from '../../../domain/errors/ValidationError.js';

function credentialsFromBody(body: unknown): CredentialsDto {
  const details: { field: string; message: string }[] = [];
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ValidationError('The request is not valid.', [
      { field: 'body', message: 'Must be a JSON object.' },
    ]);
  }
  const input = body as Record<string, unknown>;
  const username = input.username;
  const password = input.password;
  if (typeof username !== 'string' || typeof password !== 'string') {
    if (typeof username !== 'string') {
      details.push({ field: 'username', message: 'Is required and must be a string.' });
    }
    if (typeof password !== 'string') {
      details.push({ field: 'password', message: 'Is required and must be a string.' });
    }
    throw new ValidationError('The request is not valid.', details);
  }
  return { username, password };
}

function handle(
  controller: AuthController,
  action: 'register' | 'login',
  status: number,
): (request: Request, response: Response, next: NextFunction) => void {
  return (request, response, next) => {
    void (async () => {
      try {
        const dto = credentialsFromBody(request.body);
        const result = await controller[action](dto);
        response.status(status).json(result);
      } catch (error) {
        next(error);
      }
    })();
  };
}

export function createAuthRoutes(controller: AuthController): Router {
  const router = Router();
  router.post('/auth/register', handle(controller, 'register', 201));
  router.post('/auth/login', handle(controller, 'login', 200));
  return router;
}
