import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../../../domain/errors/UnauthorizedError.js';
import type { AuthPrincipal } from '../../../application/security/AuthPrincipal.js';
import type { ITokenService } from '../../../application/ports/ITokenService.js';

declare module 'express-serve-static-core' {
  interface Request {
    authPrincipal: AuthPrincipal | null;
  }
}

export class JwtAuthMiddleware {
  constructor(private readonly tokenService: ITokenService) {}

  extractPrincipal = (request: Request, _response: Response, next: NextFunction): void => {
    const authorization = request.get('authorization');
    if (authorization === undefined) {
      request.authPrincipal = null;
      next();
      return;
    }

    const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authorization);
    if (bearerMatch === null) {
      next(new UnauthorizedError());
      return;
    }

    let principal: AuthPrincipal;
    try {
      principal = this.tokenService.verify(bearerMatch[1]);
    } catch {
      next(new UnauthorizedError());
      return;
    }

    request.authPrincipal = principal;
    next();
  };
}
