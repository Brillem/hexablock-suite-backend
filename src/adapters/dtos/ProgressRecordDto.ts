import type { LevelProgressDto } from './LevelProgressDto.js';

export interface ScoreRecordDto {
  readonly gameId: 'lines' | 'merge';
  readonly bestScore: number | null;
  readonly achievedAt: string | null;
}

export interface FitRecordDto {
  readonly gameId: 'fit';
  readonly levels: readonly LevelProgressDto[];
}

export interface SortRecordDto {
  readonly gameId: 'sort';
  readonly levels: readonly LevelProgressDto[];
}

export type ProgressRecordDto = ScoreRecordDto | FitRecordDto | SortRecordDto;
