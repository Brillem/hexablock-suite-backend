import type { ProgressEntry, ScoreEntry } from './ProgressEntry.js';
import { ProgressRecord } from './ProgressRecord.js';

export class ScoreRecord extends ProgressRecord<ScoreEntry> {
  private bestScoreValue: number | null;
  private achievedAtValue: Date | null;

  constructor(
    userId: string,
    gameId: 'lines' | 'merge',
    bestScore: number | null = null,
    achievedAt: Date | null = null,
  ) {
    super(userId, gameId);
    this.bestScoreValue = bestScore;
    this.achievedAtValue = achievedAt ? new Date(achievedAt) : null;
  }

  get bestScore(): number | null {
    return this.bestScoreValue;
  }

  get achievedAt(): Date | null {
    return this.achievedAtValue ? new Date(this.achievedAtValue) : null;
  }

  merge(entries: readonly ProgressEntry[], now: Date): void {
    for (const entry of entries) {
      if (entry.type !== 'score') {
        continue;
      }
      if (this.bestScoreValue === null || entry.points > this.bestScoreValue) {
        this.bestScoreValue = entry.points;
        this.achievedAtValue = new Date(now);
      }
    }
  }
}
