import type { IAuthorizedCommand } from '../ports/IAuthorizedCommand.js';
import type { AuthPrincipal } from '../security/AuthPrincipal.js';

export interface GetAllProgressQuery extends IAuthorizedCommand {
  readonly authContext: AuthPrincipal | null;
}
