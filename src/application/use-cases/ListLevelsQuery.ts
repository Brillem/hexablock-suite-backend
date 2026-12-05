import type { LevelGameId } from '../../domain/shared/GameTypes.js';

export interface ListLevelsQuery {
  readonly gameId: LevelGameId;
  readonly updatedSince?: Date;
}
