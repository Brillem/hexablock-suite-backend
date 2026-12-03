import type { LevelGameId } from '../../domain/shared/GameTypes.js';

export interface ILevelExistencePort {
  exists(gameId: LevelGameId, levelId: number): Promise<boolean>;
}
