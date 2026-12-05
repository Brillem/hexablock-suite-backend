import type { ProgressEntry } from './ProgressEntry.js';
import type { FitRecord } from './FitRecord.js';
import type { ScoreRecord } from './ScoreRecord.js';
import type { SortRecord } from './SortRecord.js';
import type { GameId } from '../shared/GameTypes.js';

export abstract class ProgressRecord<TEntry extends ProgressEntry> {
  protected constructor(
    protected readonly userId: string,
    protected readonly gameId: GameId,
  ) {}

  getUserId(): string {
    return this.userId;
  }

  getGameId(): GameId {
    return this.gameId;
  }

  abstract merge(entries: readonly TEntry[], now: Date): void;
}

export type AnyProgressRecord = ScoreRecord | FitRecord | SortRecord;
