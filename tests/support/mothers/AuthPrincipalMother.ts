import type { AuthPrincipal } from '../../../src/application/security/AuthPrincipal.js';

export class AuthPrincipalMother {
  static player(): AuthPrincipal {
    return { userId: 'player-1', role: 'player' };
  }

  static admin(): AuthPrincipal {
    return { userId: 'admin-1', role: 'admin' };
  }
}
