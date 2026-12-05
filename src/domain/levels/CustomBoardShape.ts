import { ValidationError } from '../errors/ValidationError.js';
import type { AxialCoord } from './AxialCoord.js';
import type { IBoardShapeSpec } from './IBoardShapeSpec.js';

export class CustomBoardShape implements IBoardShapeSpec {
  readonly shape = 'custom' as const;
  readonly cells: AxialCoord[];

  constructor(cells: AxialCoord[]) {
    const details: Array<{ field: string; message: string }> = [];
    if (cells.length === 0) {
      details.push({ field: 'board.cells', message: 'Must contain at least one cell.' });
    }

    const seen = new Set<string>();
    for (const [index, cell] of cells.entries()) {
      if (!Number.isInteger(cell.q)) {
        details.push({ field: `board.cells.${index}.q`, message: 'Must be an integer.' });
      }
      if (!Number.isInteger(cell.r)) {
        details.push({ field: `board.cells.${index}.r`, message: 'Must be an integer.' });
      }
      const key = `${cell.q},${cell.r}`;
      if (seen.has(key)) {
        details.push({ field: `board.cells.${index}`, message: 'Must not duplicate another cell.' });
      }
      seen.add(key);
    }

    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }
    this.cells = cells.map(({ q, r }) => ({ q, r }));
  }

  getCells(): AxialCoord[] {
    return this.cells.map(({ q, r }) => ({ q, r }));
  }
}
