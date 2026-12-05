import type { LevelGameId } from '../shared/GameTypes.js';
import type { IBoardShapeSpec } from './IBoardShapeSpec.js';

export interface ILevelValidator<TConfig> {
  supports(gameId: LevelGameId): boolean;
  validate(board: IBoardShapeSpec, config: TConfig): void;
}
