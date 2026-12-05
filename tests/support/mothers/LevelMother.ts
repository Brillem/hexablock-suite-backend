import type { AuthPrincipal } from '../../../src/application/security/AuthPrincipal.js';
import type { PutLevelCommand } from '../../../src/application/use-cases/PutLevelCommand.js';
import type { AxialCoord } from '../../../src/domain/levels/AxialCoord.js';
import { CustomBoardShape } from '../../../src/domain/levels/CustomBoardShape.js';
import type { FitLevelConfig } from '../../../src/domain/levels/FitLevelConfig.js';
import { RadiusBoardShape } from '../../../src/domain/levels/RadiusBoardShape.js';
import type { SortLevelConfig } from '../../../src/domain/levels/SortLevelConfig.js';
import { StoredLevel } from '../../../src/domain/levels/StoredLevel.js';
import type {
  FitLevelRequestDto,
  SortLevelRequestDto,
} from '../../../src/adapters/dtos/LevelRequestDto.js';

const fitCells: AxialCoord[] = [{ q: 0, r: 0 }, { q: 1, r: 0 }];

export class LevelMother {
  private static levelIdSequence = Date.now() % 1_000_000_000;

  static uniqueLevelId(): number {
    LevelMother.levelIdSequence = (LevelMother.levelIdSequence % 2_000_000_000) + 1;
    return LevelMother.levelIdSequence;
  }

  static fitBoard(): CustomBoardShape {
    return new CustomBoardShape(fitCells);
  }

  static sortBoard(): RadiusBoardShape {
    return new RadiusBoardShape({ q: 3, r: -2 }, 2);
  }

  static fitConfig(): FitLevelConfig {
    return {
      pieces: [{ id: 1, cells: [{ q: 0, r: 0 }, { q: 1, r: 0 }] }],
      maxMoves: [3, 5, 8],
      maxTimeSeconds: [30, 60, 90],
    };
  }

  static sortConfig(): SortLevelConfig {
    return {
      goalsTarget: 5,
      seed: 12345,
      colors: ['red', 'blue'],
      initialStacks: [{ cell: { q: 3, r: -2 }, colors: ['red', 'blue'] }],
    };
  }

  static fitLevel(overrides: {
    levelId?: number;
    order?: number;
    updatedAt?: Date;
  } = {}): StoredLevel<FitLevelConfig> {
    return new StoredLevel(
      'fit',
      overrides.levelId ?? LevelMother.uniqueLevelId(),
      overrides.order ?? 1,
      LevelMother.fitBoard(),
      LevelMother.fitConfig(),
      overrides.updatedAt ?? new Date('2026-01-02T03:04:05.000Z'),
    );
  }

  static sortLevel(overrides: {
    levelId?: number;
    order?: number;
    updatedAt?: Date;
  } = {}): StoredLevel<SortLevelConfig> {
    return new StoredLevel(
      'sort',
      overrides.levelId ?? LevelMother.uniqueLevelId(),
      overrides.order ?? 1,
      LevelMother.sortBoard(),
      LevelMother.sortConfig(),
      overrides.updatedAt ?? new Date('2026-01-02T03:04:05.000Z'),
    );
  }

  static fitRequest(overrides: Partial<FitLevelRequestDto> = {}): FitLevelRequestDto {
    return {
      schemaVersion: 1,
      gameId: 'fit',
      levelId: LevelMother.uniqueLevelId(),
      order: 1,
      board: { shape: 'custom', cells: fitCells.map(({ q, r }) => ({ q, r })) },
      fit: {
        pieces: [{ id: 1, cells: fitCells.map(({ q, r }) => ({ q, r })) }],
        scoring: { maxMoves: [3, 5, 8], maxTimeSeconds: [30, 60, 90] },
      },
      ...overrides,
    };
  }

  static sortRequest(overrides: Partial<SortLevelRequestDto> = {}): SortLevelRequestDto {
    return {
      schemaVersion: 1,
      gameId: 'sort',
      levelId: LevelMother.uniqueLevelId(),
      order: 1,
      board: {
        shape: 'radius',
        center: { q: 3, r: -2 },
        radius: 2,
      },
      sort: {
        goalsTarget: 5,
        seed: 12345,
        colors: ['red', 'blue'],
        initialStacks: [{ cell: { q: 3, r: -2 }, colors: ['red', 'blue'] }],
      },
      ...overrides,
    };
  }

  static fitCommand(
    authContext: AuthPrincipal | null = { userId: 'admin-id', role: 'admin' },
  ): PutLevelCommand<FitLevelConfig> {
    return {
      authContext,
      gameId: 'fit',
      levelId: LevelMother.uniqueLevelId(),
      order: 1,
      board: LevelMother.fitBoard(),
      config: LevelMother.fitConfig(),
    };
  }

  static sortCommand(
    authContext: AuthPrincipal | null = { userId: 'admin-id', role: 'admin' },
  ): PutLevelCommand<SortLevelConfig> {
    return {
      authContext,
      gameId: 'sort',
      levelId: LevelMother.uniqueLevelId(),
      order: 1,
      board: LevelMother.sortBoard(),
      config: LevelMother.sortConfig(),
    };
  }
}
