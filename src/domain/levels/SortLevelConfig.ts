import type { AxialCoord } from './AxialCoord.js';
import type { Color } from './Color.js';

export interface SortLevelConfig {
  readonly goalsTarget: number;
  readonly seed: number;
  readonly colors: Color[];
  readonly initialStacks: Array<{
    readonly cell: AxialCoord;
    readonly colors: Color[];
  }>;
}
