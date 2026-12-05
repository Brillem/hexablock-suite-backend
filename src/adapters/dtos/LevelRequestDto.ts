import type { Color } from '../../domain/levels/Color.js';

export interface AxialCoordDto {
  q: number;
  r: number;
}

export interface RadiusBoardDto {
  shape: 'radius';
  center: AxialCoordDto;
  radius: number;
}

export interface CustomBoardDto {
  shape: 'custom';
  cells: AxialCoordDto[];
}

export type BoardDto = RadiusBoardDto | CustomBoardDto;

export interface FitConfigDto {
  pieces: Array<{ id: number; cells: AxialCoordDto[] }>;
  scoring: {
    maxMoves: [number, number, number];
    maxTimeSeconds: [number, number, number];
  };
}

export interface SortConfigDto {
  goalsTarget: number;
  seed: number;
  colors: Color[];
  initialStacks?: Array<{ cell: AxialCoordDto; colors: Color[] }>;
}

interface LevelRequestCommonDto {
  schemaVersion: 1;
  levelId: number;
  order: number;
  board: BoardDto;
}

export interface FitLevelRequestDto extends LevelRequestCommonDto {
  gameId: 'fit';
  fit: FitConfigDto;
}

export interface SortLevelRequestDto extends LevelRequestCommonDto {
  gameId: 'sort';
  sort: SortConfigDto;
}

export type LevelRequestDto = FitLevelRequestDto | SortLevelRequestDto;
