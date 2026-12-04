import type { AuthPrincipal } from '../security/AuthPrincipal.js';
import type { IAuthorizedCommand } from '../ports/IAuthorizedCommand.js';
import type { LevelGameId } from '../../domain/shared/GameTypes.js';
import type { IBoardShapeSpec } from '../../domain/levels/IBoardShapeSpec.js';

export interface PutLevelCommand<TConfig> extends IAuthorizedCommand {
  readonly authContext: AuthPrincipal | null;
  readonly gameId: LevelGameId;
  readonly levelId: number;
  readonly order: number;
  readonly board: IBoardShapeSpec;
  readonly config: TConfig;
}
