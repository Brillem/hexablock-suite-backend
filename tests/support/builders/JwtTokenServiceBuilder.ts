import { expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../../src/domain/errors/UnauthorizedError.js';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService.js';
import { AuthPrincipalMother } from '../mothers/AuthPrincipalMother.js';

export class JwtTokenServiceBuilder {
  private readonly secret = 'in-memory-test-secret-with-at-least-32-characters';
  private readonly service = new JwtTokenService(this.secret);
  private expectedPrincipal = AuthPrincipalMother.player();
  private token = '';
  private actualPrincipal: ReturnType<JwtTokenService['verify']> | undefined;
  private actualError: unknown;

  givenValidPrincipal(): this {
    this.expectedPrincipal = AuthPrincipalMother.player();
    return this;
  }

  givenInvalidToken(): this {
    this.token = 'not-a-valid-jwt';
    return this;
  }

  givenExpiredToken(): this {
    this.token = jwt.sign(
      { role: this.expectedPrincipal.role },
      this.secret,
      { subject: this.expectedPrincipal.userId, expiresIn: -1 },
    );
    return this;
  }

  whenPrincipalIsSignedAndVerified(): this {
    this.token = this.service.sign(this.expectedPrincipal);
    return this.whenTokenIsVerified();
  }

  whenTokenIsVerified(): this {
    try {
      this.actualPrincipal = this.service.verify(this.token);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenVerifiedPrincipalMatches(): this {
    expect(this.actualPrincipal).toEqual(this.expectedPrincipal);
    return this;
  }

  thenUnauthorizedErrorWasRaised(): this {
    expect(this.actualError).toBeInstanceOf(UnauthorizedError);
    return this;
  }
}
