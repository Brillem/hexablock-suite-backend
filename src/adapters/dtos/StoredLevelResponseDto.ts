import type {
  BoardDto,
  FitConfigDto,
  SortConfigDto,
} from './LevelRequestDto.js';
import type { LevelGameId } from '../../domain/shared/GameTypes.js';

interface StoredLevelResponseCommonDto {
  schemaVersion: 1;
  gameId: LevelGameId;
  levelId: number;
  order: number;
  board: BoardDto;
  updatedAt: string;
}

export interface FitStoredLevelResponseDto extends StoredLevelResponseCommonDto {
  gameId: 'fit';
  fit: FitConfigDto;
}

export interface SortStoredLevelResponseDto extends StoredLevelResponseCommonDto {
  gameId: 'sort';
  sort: SortConfigDto & { initialStacks: NonNullable<SortConfigDto['initialStacks']> };
}

export type StoredLevelResponseDto =
  | FitStoredLevelResponseDto
  | SortStoredLevelResponseDto;
