import { expect } from 'vitest';
import type { FitRecord } from '../../../src/domain/progress/FitRecord.js';
import type { ScoreRecord } from '../../../src/domain/progress/ScoreRecord.js';
import type { SortRecord } from '../../../src/domain/progress/SortRecord.js';
import { ProgressMother } from '../mothers/ProgressMother.js';

export class ProgressDomainBuilder {
  private readonly originalScore = ProgressMother.score();
  private readonly originalMerge = ProgressMother.score(
    'merge',
    80,
    new Date('2026-01-01T00:00:00.000Z'),
    'user-1',
    128,
  );
  private readonly originalFit = ProgressMother.fit([
    { levelId: 1, stars: 2, achievedAt: new Date('2026-01-01T00:00:00.000Z') },
  ]);
  private readonly originalSort = ProgressMother.sort([
    { levelId: 1, bestMoves: 10, achievedAt: new Date('2026-01-01T00:00:00.000Z') },
  ]);
  private scoreResult: ScoreRecord | undefined;
  private fitResult: FitRecord | undefined;
  private sortResult: SortRecord | undefined;

  whenMergingScore(points: number, achievedAt: Date): this {
    this.originalScore.merge([{ type: 'score', points }], achievedAt);
    this.scoreResult = this.originalScore;
    return this;
  }

  whenMergingTiles(entries: ReadonlyArray<{ points: number; bestTile: number }>, achievedAt: Date): this {
    this.originalMerge.merge(
      entries.map((entry) => ({ type: 'score' as const, ...entry })),
      achievedAt,
    );
    this.scoreResult = this.originalMerge;
    return this;
  }

  whenMergingStars(stars: number, achievedAt: Date): this {
    this.originalFit.merge([{ type: 'levelRated', levelId: 1, stars }], achievedAt);
    this.fitResult = this.originalFit;
    return this;
  }

  whenMergingMoves(moves: number, achievedAt: Date): this {
    this.originalSort.merge([{ type: 'levelCompleted', levelId: 1, moves }], achievedAt);
    this.sortResult = this.originalSort;
    return this;
  }

  thenScoreIs(bestScore: number, achievedAt: Date): this {
    expect(this.scoreResult).toMatchObject({ bestScore, achievedAt });
    return this;
  }

  thenScoreIsOriginal(): this {
    expect(this.scoreResult?.bestScore).toBe(80);
    expect(this.scoreResult?.achievedAt).toEqual(new Date('2026-01-01T00:00:00.000Z'));
    return this;
  }

  thenBestTileIs(bestTile: number | null): this {
    expect(this.scoreResult?.bestTile).toBe(bestTile);
    return this;
  }

  thenStarsAre(stars: number, achievedAt: Date): this {
    expect(this.fitResult?.levels[0]).toEqual({ levelId: 1, stars, achievedAt });
    return this;
  }

  thenFitIsOriginal(): this {
    expect(this.fitResult?.levels[0]).toEqual({
      levelId: 1,
      stars: 2,
      achievedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    return this;
  }

  thenMovesAre(moves: number, achievedAt: Date): this {
    expect(this.sortResult?.levels[0]).toEqual({ levelId: 1, bestMoves: moves, achievedAt });
    return this;
  }

  thenSortIsOriginal(): this {
    expect(this.sortResult?.levels[0]).toEqual({
      levelId: 1,
      bestMoves: 10,
      achievedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    return this;
  }
}
