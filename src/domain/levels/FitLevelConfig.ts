import type { AxialCoord } from './AxialCoord.js';

export interface FitLevelConfig {
  readonly pieces: Array<{
    readonly id: number;
    readonly cells: AxialCoord[];
  }>;
  readonly maxMoves: readonly [number, number, number];
  readonly maxTimeSeconds: readonly [number, number, number];
}
