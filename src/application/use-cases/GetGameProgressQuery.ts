import type { GameId } from '../../domain/shared/GameTypes.js';
import type { IAuthorizedCommand } from '../ports/IAuthorizedCommand.js';
import type { AuthPrincipal } from '../security/AuthPrincipal.js';

export interface GetGameProgressQuery extends IAuthorizedCommand {
  readonly authContext: AuthPrincipal | null;
  readonly gameId: GameId;
}
