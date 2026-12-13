import type { LevelProgressDto } from './LevelProgressDto.js';

export interface ScoreRecordDto {
  readonly gameId: 'lines';
  readonly bestScore: number | null;
  readonly achievedAt: string | null;
}

/** Hexa Merge also keeps the highest tile reached. */
export interface MergeRecordDto {
  readonly gameId: 'merge';
  readonly bestScore: number | null;
  readonly achievedAt: string | null;
  readonly bestTile: number | null;
}

export interface FitRecordDto {
  readonly gameId: 'fit';
  readonly levels: readonly LevelProgressDto[];
}

export interface SortRecordDto {
  readonly gameId: 'sort';
  readonly levels: readonly LevelProgressDto[];
}

export type ProgressRecordDto = ScoreRecordDto | MergeRecordDto | FitRecordDto | SortRecordDto;
