import type { AnyProgressRecord } from '../../domain/progress/ProgressRecord.js';
import type { GameId } from '../../domain/shared/GameTypes.js';

export interface IProgressRepository {
  findAllByUser(userId: string): Promise<AnyProgressRecord[]>;
  findByUserAndGame(userId: string, gameId: GameId): Promise<AnyProgressRecord | null>;
  save(record: AnyProgressRecord): Promise<AnyProgressRecord>;
}
