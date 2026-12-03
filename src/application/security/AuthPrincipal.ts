import type { UserRole } from '../../domain/shared/UserRole.js';

export interface AuthPrincipal {
  readonly userId: string;
  readonly role: UserRole;
}
