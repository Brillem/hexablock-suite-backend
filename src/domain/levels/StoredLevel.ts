import type { LevelGameId } from '../shared/GameTypes.js';
import type { IBoardShapeSpec } from './IBoardShapeSpec.js';
import type { FitLevelConfig } from './FitLevelConfig.js';
import type { SortLevelConfig } from './SortLevelConfig.js';

export class StoredLevel<TConfig = FitLevelConfig | SortLevelConfig> {
  constructor(
    readonly gameId: LevelGameId,
    readonly levelId: number,
    readonly order: number,
    readonly board: IBoardShapeSpec,
    readonly config: TConfig,
    readonly updatedAt: Date,
  ) {}

  getKey(): string {
    return `${this.gameId}-${this.levelId}`;
  }
}
