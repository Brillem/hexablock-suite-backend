import type { GameId } from '../../domain/shared/GameTypes.js';
import type { IAuthorizedCommand } from '../ports/IAuthorizedCommand.js';
import type { AuthPrincipal } from '../security/AuthPrincipal.js';

export interface GetLeaderboardQuery extends IAuthorizedCommand {
  readonly authContext: AuthPrincipal | null;
  readonly gameId: GameId;
  readonly levelId?: number;
  readonly limit: number;
  readonly offset: number;
}
