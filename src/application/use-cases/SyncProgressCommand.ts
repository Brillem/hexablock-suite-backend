import type { AuthPrincipal } from '../security/AuthPrincipal.js';
import type { IAuthorizedCommand } from '../ports/IAuthorizedCommand.js';
import type { ProgressEntry } from '../../domain/progress/ProgressEntry.js';
import type { GameId } from '../../domain/shared/GameTypes.js';

export interface SyncProgressCommand extends IAuthorizedCommand {
  readonly authContext: AuthPrincipal | null;
  readonly gameId: GameId;
  readonly entries: readonly ProgressEntry[];
}
