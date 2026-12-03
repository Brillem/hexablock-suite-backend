import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../../domain/errors/UnauthorizedError.js';
import type { UserRole } from '../../domain/shared/UserRole.js';
import type { AuthPrincipal } from '../../application/security/AuthPrincipal.js';
import type { ITokenService } from '../../application/ports/ITokenService.js';

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: SignOptions['expiresIn'] = '7d',
  ) {}

  sign(principal: AuthPrincipal): string {
    return jwt.sign({ role: principal.role }, this.secret, {
      subject: principal.userId,
      expiresIn: this.expiresIn,
    });
  }

  verify(token: string): AuthPrincipal {
    let payload: jwt.JwtPayload;

    try {
      const verified = jwt.verify(token, this.secret);
      if (typeof verified === 'string') {
        throw new UnauthorizedError();
      }
      payload = verified;
    } catch {
      throw new UnauthorizedError();
    }

    if (typeof payload.sub !== 'string' || !isUserRole(payload.role)) {
      throw new UnauthorizedError();
    }

    return {
      userId: payload.sub,
      role: payload.role,
    };
  }
}

function isUserRole(role: unknown): role is UserRole {
  return role === 'player' || role === 'admin';
}
