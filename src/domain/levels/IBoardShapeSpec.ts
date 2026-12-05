import type { AxialCoord } from './AxialCoord.js';

export interface IBoardShapeSpec {
  readonly shape: 'radius' | 'custom';
  getCells(): AxialCoord[];
}
