import { ValidationError } from '../errors/ValidationError.js';
import type { LevelGameId } from '../shared/GameTypes.js';
import { isColor } from './Color.js';
import type { SortLevelConfig } from './SortLevelConfig.js';
import type { IBoardShapeSpec } from './IBoardShapeSpec.js';
import type { ILevelValidator } from './ILevelValidator.js';
import { RadiusBoardShape } from './RadiusBoardShape.js';

function cellKey(cell: { q: number; r: number }): string {
  return `${cell.q},${cell.r}`;
}

export class SortLevelValidator implements ILevelValidator<SortLevelConfig> {
  supports(gameId: LevelGameId): boolean {
    return gameId === 'sort';
  }

  validate(board: IBoardShapeSpec, config: SortLevelConfig): void {
    const details: Array<{ field: string; message: string }> = [];
    if (!(board instanceof RadiusBoardShape) || board.radius !== 2) {
      details.push({ field: 'board', message: 'Must be a radius board with radius 2 for a Sort level.' });
    }

    if (!Number.isInteger(config.goalsTarget) || config.goalsTarget < 1) {
      details.push({ field: 'sort.goalsTarget', message: 'Must be an integer greater than or equal to 1.' });
    }
    if (!Number.isInteger(config.seed)) {
      details.push({ field: 'sort.seed', message: 'Must be an integer.' });
    }
    if (config.colors.length < 2) {
      details.push({ field: 'sort.colors', message: 'Must contain at least 2 colors.' });
    }
    const palette = new Set<string>();
    for (const [index, color] of config.colors.entries()) {
      if (!isColor(color)) {
        details.push({ field: `sort.colors.${index}`, message: 'Must be one of the supported colors.' });
      }
      if (palette.has(color)) {
        details.push({ field: `sort.colors.${index}`, message: 'Must not duplicate another color.' });
      }
      palette.add(color);
    }

    const boardCells = new Set(board.getCells().map(cellKey));
    const occupiedCells = new Set<string>();
    for (const [index, stack] of config.initialStacks.entries()) {
      const key = cellKey(stack.cell);
      if (!Number.isInteger(stack.cell.q) || !Number.isInteger(stack.cell.r)) {
        details.push({ field: `sort.initialStacks.${index}.cell`, message: 'Coordinates must be integers.' });
      }
      if (!boardCells.has(key)) {
        details.push({ field: `sort.initialStacks.${index}.cell`, message: 'Must be inside the board.' });
      }
      if (occupiedCells.has(key)) {
        details.push({ field: `sort.initialStacks.${index}.cell`, message: 'Must not duplicate another stack cell.' });
      }
      occupiedCells.add(key);

      if (stack.colors.length < 1 || stack.colors.length > 10) {
        details.push({ field: `sort.initialStacks.${index}.colors`, message: 'Must contain between 1 and 10 colors.' });
      }
      for (const [colorIndex, color] of stack.colors.entries()) {
        if (!isColor(color)) {
          details.push({
            field: `sort.initialStacks.${index}.colors.${colorIndex}`,
            message: 'Must be one of the supported colors.',
          });
        } else if (!palette.has(color)) {
          details.push({
            field: `sort.initialStacks.${index}.colors.${colorIndex}`,
            message: 'Must be included in sort.colors.',
          });
        }
      }
      if (stack.colors.length === 10 && stack.colors.every((color) => color === stack.colors[0])) {
        details.push({
          field: `sort.initialStacks.${index}.colors`,
          message: 'A stack of ten tiles of one color is already complete.',
        });
      }
    }

    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }
  }
}
