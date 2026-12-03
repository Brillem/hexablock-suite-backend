import type { AuthPrincipal } from '../security/AuthPrincipal.js';

export interface IAuthorizedCommand {
  readonly authContext: AuthPrincipal | null;
}
