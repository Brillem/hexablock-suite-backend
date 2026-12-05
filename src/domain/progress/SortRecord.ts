import type { LevelCompletedEntry, ProgressEntry } from './ProgressEntry.js';
import { ProgressRecord } from './ProgressRecord.js';

export interface SortLevelProgress {
  readonly levelId: number;
  readonly bestMoves: number;
  readonly achievedAt: Date;
}

export class SortRecord extends ProgressRecord<LevelCompletedEntry> {
  private readonly levelsById = new Map<number, SortLevelProgress>();

  constructor(userId: string, levels: readonly SortLevelProgress[] = []) {
    super(userId, 'sort');
    for (const level of levels) {
      this.levelsById.set(level.levelId, {
        ...level,
        achievedAt: new Date(level.achievedAt),
      });
    }
  }

  get levels(): readonly SortLevelProgress[] {
    return [...this.levelsById.values()]
      .sort((left, right) => left.levelId - right.levelId)
      .map((level) => ({ ...level, achievedAt: new Date(level.achievedAt) }));
  }

  merge(entries: readonly ProgressEntry[], now: Date): void {
    for (const entry of entries) {
      if (entry.type !== 'levelCompleted') {
        continue;
      }
      const current = this.levelsById.get(entry.levelId);
      if (!current || entry.moves < current.bestMoves) {
        this.levelsById.set(entry.levelId, {
          levelId: entry.levelId,
          bestMoves: entry.moves,
          achievedAt: new Date(now),
        });
      }
    }
  }
}
