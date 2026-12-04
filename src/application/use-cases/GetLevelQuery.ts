import type { LevelGameId } from '../../domain/shared/GameTypes.js';

export interface GetLevelQuery {
  readonly gameId: LevelGameId;
  readonly levelId: number;
}
