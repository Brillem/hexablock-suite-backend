import { FitRecord } from '../../../src/domain/progress/FitRecord.js';
import type { ProgressEntry } from '../../../src/domain/progress/ProgressEntry.js';
import { ScoreRecord } from '../../../src/domain/progress/ScoreRecord.js';
import { SortRecord } from '../../../src/domain/progress/SortRecord.js';

export class ProgressMother {
  static score(
    gameId: 'lines' | 'merge' = 'lines',
    bestScore: number | null = 80,
    achievedAt: Date | null = new Date('2026-01-01T00:00:00.000Z'),
    userId = 'user-1',
    bestTile: number | null = null,
  ): ScoreRecord {
    return new ScoreRecord(userId, gameId, bestScore, achievedAt, bestTile);
  }

  static fit(
    levels: Array<{ levelId: number; stars: number; achievedAt: Date }> = [],
    userId = 'user-1',
  ): FitRecord {
    return new FitRecord(userId, levels);
  }

  static sort(
    levels: Array<{ levelId: number; bestMoves: number; achievedAt: Date }> = [],
    userId = 'user-1',
  ): SortRecord {
    return new SortRecord(userId, levels);
  }

  static scoreEntry(points = 80): ProgressEntry {
    return { type: 'score', points };
  }

  static tileEntry(points: number, bestTile: number): ProgressEntry {
    return { type: 'score', points, bestTile };
  }

  static ratedEntry(levelId = 1, stars = 3): ProgressEntry {
    return { type: 'levelRated', levelId, stars };
  }

  static completedEntry(levelId = 1, moves = 10): ProgressEntry {
    return { type: 'levelCompleted', levelId, moves };
  }
}
