import type { LevelRatedEntry, ProgressEntry } from './ProgressEntry.js';
import { ProgressRecord } from './ProgressRecord.js';

export interface FitLevelProgress {
  readonly levelId: number;
  readonly stars: number;
  readonly achievedAt: Date;
}

export class FitRecord extends ProgressRecord<LevelRatedEntry> {
  private readonly levelsById = new Map<number, FitLevelProgress>();

  constructor(userId: string, levels: readonly FitLevelProgress[] = []) {
    super(userId, 'fit');
    for (const level of levels) {
      this.levelsById.set(level.levelId, {
        ...level,
        achievedAt: new Date(level.achievedAt),
      });
    }
  }

  get levels(): readonly FitLevelProgress[] {
    return [...this.levelsById.values()]
      .sort((left, right) => left.levelId - right.levelId)
      .map((level) => ({ ...level, achievedAt: new Date(level.achievedAt) }));
  }

  merge(entries: readonly ProgressEntry[], now: Date): void {
    for (const entry of entries) {
      if (entry.type !== 'levelRated') {
        continue;
      }
      const current = this.levelsById.get(entry.levelId);
      if (!current || entry.stars > current.stars) {
        this.levelsById.set(entry.levelId, {
          levelId: entry.levelId,
          stars: entry.stars,
          achievedAt: new Date(now),
        });
      }
    }
  }
}
