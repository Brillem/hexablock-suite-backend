import { ValidationError } from '../errors/ValidationError.js';
import type { LevelGameId } from '../shared/GameTypes.js';
import type { AxialCoord } from './AxialCoord.js';
import type { FitLevelConfig } from './FitLevelConfig.js';
import type { IBoardShapeSpec } from './IBoardShapeSpec.js';
import type { ILevelValidator } from './ILevelValidator.js';

export class FitLevelValidator implements ILevelValidator<FitLevelConfig> {
  supports(gameId: LevelGameId): boolean {
    return gameId === 'fit';
  }

  validate(board: IBoardShapeSpec, config: FitLevelConfig): void {
    const details: Array<{ field: string; message: string }> = [];
    if (board.shape !== 'custom') {
      details.push({ field: 'board.shape', message: 'Must be custom for a Fit level.' });
    }

    const pieceIds = new Set<number>();
    let pieceCellCount = 0;
    for (const [index, piece] of config.pieces.entries()) {
      if (!Number.isInteger(piece.id) || piece.id < 1) {
        details.push({ field: `fit.pieces.${index}.id`, message: 'Must be an integer greater than or equal to 1.' });
      }
      if (pieceIds.has(piece.id)) {
        details.push({ field: `fit.pieces.${index}.id`, message: 'Must be unique within the level.' });
      }
      pieceIds.add(piece.id);

      if (piece.cells.length === 0) {
        details.push({ field: `fit.pieces.${index}.cells`, message: 'Must contain at least one cell.' });
      }
      pieceCellCount += piece.cells.length;
      this.validateCoordinates(piece.cells, `fit.pieces.${index}.cells`, details);
    }

    if (config.pieces.length === 0) {
      details.push({ field: 'fit.pieces', message: 'Must contain at least one piece.' });
    }
    if (pieceCellCount !== board.getCells().length) {
      details.push({ field: 'fit.pieces', message: "The pieces' cells must add up to the board area." });
    }

    this.validateThresholds(config.maxMoves, 'fit.scoring.maxMoves', details);
    this.validateThresholds(config.maxTimeSeconds, 'fit.scoring.maxTimeSeconds', details);
    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }
  }

  private validateThresholds(
    values: readonly number[],
    field: string,
    details: Array<{ field: string; message: string }>,
  ): void {
    if (values.length !== 3 || values.some((value) => !Number.isInteger(value) || value < 1)) {
      details.push({ field, message: 'Must contain 3 positive integers.' });
      return;
    }
    if (!(values[0] < values[1] && values[1] < values[2])) {
      details.push({ field, message: 'Must contain 3 increasing values.' });
    }
  }

  private validateCoordinates(
    cells: AxialCoord[],
    field: string,
    details: Array<{ field: string; message: string }>,
  ): void {
    for (const [index, cell] of cells.entries()) {
      if (!Number.isInteger(cell.q)) {
        details.push({ field: `${field}.${index}.q`, message: 'Must be an integer.' });
      }
      if (!Number.isInteger(cell.r)) {
        details.push({ field: `${field}.${index}.r`, message: 'Must be an integer.' });
      }
    }
  }
}
