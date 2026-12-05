import type { ILevelExistencePort } from './ILevelExistencePort.js';
import type { LevelGameId } from '../../domain/shared/GameTypes.js';
import type { StoredLevel } from '../../domain/levels/StoredLevel.js';

export interface ILevelRepository extends ILevelExistencePort {
  findByGame(gameId: LevelGameId, updatedSince?: Date): Promise<StoredLevel[]>;
  findById(gameId: LevelGameId, levelId: number): Promise<StoredLevel | null>;
  save<TConfig>(level: StoredLevel<TConfig>): Promise<StoredLevel<TConfig>>;
}
