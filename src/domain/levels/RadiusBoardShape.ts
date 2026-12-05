import { ValidationError } from '../errors/ValidationError.js';
import type { AxialCoord } from './AxialCoord.js';
import type { IBoardShapeSpec } from './IBoardShapeSpec.js';

export class RadiusBoardShape implements IBoardShapeSpec {
  readonly shape = 'radius' as const;

  constructor(
    readonly center: AxialCoord,
    readonly radius: number,
  ) {
    const details: Array<{ field: string; message: string }> = [];
    if (!Number.isInteger(center.q)) {
      details.push({ field: 'board.center.q', message: 'Must be an integer.' });
    }
    if (!Number.isInteger(center.r)) {
      details.push({ field: 'board.center.r', message: 'Must be an integer.' });
    }
    if (!Number.isInteger(radius) || radius < 1) {
      details.push({ field: 'board.radius', message: 'Must be an integer greater than or equal to 1.' });
    }
    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }
  }

  getCells(): AxialCoord[] {
    const cells: AxialCoord[] = [];
    for (let dq = -this.radius; dq <= this.radius; dq += 1) {
      for (let dr = -this.radius; dr <= this.radius; dr += 1) {
        if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) <= this.radius) {
          cells.push({ q: this.center.q + dq, r: this.center.r + dr });
        }
      }
    }
    return cells;
  }
}
