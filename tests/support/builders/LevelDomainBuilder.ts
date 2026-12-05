import { expect } from 'vitest';
import type { AxialCoord } from '../../../src/domain/levels/AxialCoord.js';
import { CustomBoardShape } from '../../../src/domain/levels/CustomBoardShape.js';
import { FitLevelValidator } from '../../../src/domain/levels/FitLevelValidator.js';
import type { FitLevelConfig } from '../../../src/domain/levels/FitLevelConfig.js';
import type { IBoardShapeSpec } from '../../../src/domain/levels/IBoardShapeSpec.js';
import { RadiusBoardShape } from '../../../src/domain/levels/RadiusBoardShape.js';
import { SortLevelValidator } from '../../../src/domain/levels/SortLevelValidator.js';
import type { SortLevelConfig } from '../../../src/domain/levels/SortLevelConfig.js';
import type { Color } from '../../../src/domain/levels/Color.js';
import { LevelMother } from '../mothers/LevelMother.js';

export class LevelDomainBuilder {
  private readonly fitValidator = new FitLevelValidator();
  private readonly sortValidator = new SortLevelValidator();
  private actualCells: AxialCoord[] | undefined;
  private actualError: unknown;
  private board: IBoardShapeSpec = LevelMother.fitBoard();
  private fitConfig: FitLevelConfig = LevelMother.fitConfig();
  private sortConfig: SortLevelConfig = LevelMother.sortConfig();

  async whenRadiusCellsAreGenerated(center: AxialCoord, radius: number): Promise<this> {
    try {
      this.actualCells = new RadiusBoardShape(center, radius).getCells();
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenCustomBoardIsConstructed(cells: AxialCoord[]): Promise<this> {
    try {
      this.actualCells = new CustomBoardShape(cells).getCells();
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenRadiusBoardIsConstructed(center: AxialCoord, radius: number): Promise<this> {
    try {
      this.actualCells = new RadiusBoardShape(center, radius).getCells();
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  givenValidFitLevel(): this {
    this.board = LevelMother.fitBoard();
    this.fitConfig = LevelMother.fitConfig();
    return this;
  }

  givenFitLevelWithRadiusBoard(): this {
    this.board = new RadiusBoardShape({ q: 0, r: 0 }, 2);
    this.fitConfig = LevelMother.fitConfig();
    return this;
  }

  givenFitLevelWithDuplicatePieceIds(): this {
    this.givenValidFitLevel();
    this.fitConfig = {
      ...this.fitConfig,
      pieces: [
        { id: 1, cells: [{ q: 0, r: 0 }] },
        { id: 1, cells: [{ q: 1, r: 0 }] },
      ],
    };
    return this;
  }

  givenFitLevelWithWrongPieceArea(): this {
    this.givenValidFitLevel();
    this.fitConfig = {
      ...this.fitConfig,
      pieces: [{ id: 1, cells: [{ q: 0, r: 0 }] }],
    };
    return this;
  }

  givenFitLevelWithInvalidMoveThresholds(): this {
    this.givenValidFitLevel();
    this.fitConfig = { ...this.fitConfig, maxMoves: [3, 3, 8] };
    return this;
  }

  givenFitLevelWithInvalidTimeThresholds(): this {
    this.givenValidFitLevel();
    this.fitConfig = { ...this.fitConfig, maxTimeSeconds: [30, 20, 90] };
    return this;
  }

  givenFitLevelWithNonPositiveThresholds(): this {
    this.givenValidFitLevel();
    this.fitConfig = { ...this.fitConfig, maxMoves: [0, 3, 8] };
    return this;
  }

  async whenFitValidationRuns(): Promise<this> {
    try {
      this.fitValidator.validate(this.board, this.fitConfig);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  givenValidSortLevel(): this {
    this.board = LevelMother.sortBoard();
    this.sortConfig = LevelMother.sortConfig();
    return this;
  }

  givenSortLevelWithCustomBoard(): this {
    this.board = LevelMother.fitBoard();
    this.sortConfig = LevelMother.sortConfig();
    return this;
  }

  givenSortLevelWithWrongRadius(): this {
    this.board = new RadiusBoardShape({ q: 3, r: -2 }, 1);
    this.sortConfig = LevelMother.sortConfig();
    return this;
  }

  givenSortLevelWithInvalidGoalsTarget(): this {
    this.givenValidSortLevel();
    this.sortConfig = { ...this.sortConfig, goalsTarget: 0 };
    return this;
  }

  givenSortLevelWithInvalidSeed(): this {
    this.givenValidSortLevel();
    this.sortConfig = { ...this.sortConfig, seed: 1.5 };
    return this;
  }

  givenSortLevelWithTooFewColors(): this {
    this.givenValidSortLevel();
    this.sortConfig = { ...this.sortConfig, colors: ['red'] };
    return this;
  }

  givenSortLevelWithDuplicateColors(): this {
    this.givenValidSortLevel();
    this.sortConfig = { ...this.sortConfig, colors: ['red', 'red'] };
    return this;
  }

  givenSortLevelWithUnsupportedColor(color: string): this {
    this.givenValidSortLevel();
    this.sortConfig = { ...this.sortConfig, colors: [color as Color, 'blue'] };
    return this;
  }

  givenSortLevelWithStackOutsideBoard(): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      initialStacks: [{ cell: { q: 100, r: 100 }, colors: ['red'] }],
    };
    return this;
  }

  givenSortLevelWithDuplicateStackCells(): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      initialStacks: [
        { cell: { q: 3, r: -2 }, colors: ['red'] },
        { cell: { q: 3, r: -2 }, colors: ['blue'] },
      ],
    };
    return this;
  }

  givenSortLevelWithColorOutsidePalette(): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      initialStacks: [{ cell: { q: 3, r: -2 }, colors: ['green'] }],
    };
    return this;
  }

  givenSortLevelWithUnsupportedStackColor(color: string): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      initialStacks: [{ cell: { q: 3, r: -2 }, colors: [color as Color] }],
    };
    return this;
  }

  givenSortLevelWithAllSupportedColors(): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      colors: ['red', 'blue', 'green', 'yellow', 'purple', 'orange'],
      initialStacks: [],
    };
    return this;
  }

  givenSortLevelWithTenIdenticalTiles(): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      initialStacks: [{
        cell: { q: 3, r: -2 },
      colors: Array.from({ length: 10 }, (): Color => 'red'),
      }],
    };
    return this;
  }

  givenSortLevelWithTooManyTiles(): this {
    this.givenValidSortLevel();
    this.sortConfig = {
      ...this.sortConfig,
      initialStacks: [{
        cell: { q: 3, r: -2 },
        colors: Array.from({ length: 11 }, (): Color => 'red'),
      }],
    };
    return this;
  }

  async whenSortValidationRuns(): Promise<this> {
    try {
      this.sortValidator.validate(this.board, this.sortConfig);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenRadiusHasCellCount(count: number): this {
    expect(this.actualCells).toHaveLength(count);
    return this;
  }

  thenRadiusContains(cell: AxialCoord): this {
    expect(this.actualCells).toContainEqual(cell);
    return this;
  }

  thenCellsAre(cells: AxialCoord[]): this {
    expect(this.actualCells).toEqual(cells);
    return this;
  }

  thenValidationSucceeds(): this {
    expect(this.actualError).toBeUndefined();
    return this;
  }

  thenValidationFailsFor(...fields: string[]): this {
    expect(this.actualError).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(
      (this.actualError as { details?: Array<{ field: string }> }).details?.map(({ field }) => field),
    ).toEqual(expect.arrayContaining(fields));
    return this;
  }
}
