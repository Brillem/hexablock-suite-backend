import type { AuthPrincipal } from '../security/AuthPrincipal.js';

export interface ITokenService {
  sign(principal: AuthPrincipal): string;
  verify(token: string): AuthPrincipal;
}
