import type { ILevelRepository } from '../../../application/ports/ILevelRepository.js';
import type { FitLevelConfig } from '../../../domain/levels/FitLevelConfig.js';
import type { AxialCoord } from '../../../domain/levels/AxialCoord.js';
import { isColor } from '../../../domain/levels/Color.js';
import { CustomBoardShape } from '../../../domain/levels/CustomBoardShape.js';
import type { IBoardShapeSpec } from '../../../domain/levels/IBoardShapeSpec.js';
import { RadiusBoardShape } from '../../../domain/levels/RadiusBoardShape.js';
import type { SortLevelConfig } from '../../../domain/levels/SortLevelConfig.js';
import { StoredLevel } from '../../../domain/levels/StoredLevel.js';
import type { LevelGameId } from '../../../domain/shared/GameTypes.js';
import type { ISQLDatabaseClient } from './ISQLDatabaseClient.js';

interface LevelRow {
  game_id: string;
  level_id: number;
  level_order: number;
  board: unknown;
  config: unknown;
  updated_at: Date | string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(value: unknown, field: string): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new Error(`The stored ${field} JSON is invalid.`);
  }
}

function readInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new Error(`The stored ${field} must be an integer.`);
  }
  return value;
}

function readCell(value: unknown, field: string): AxialCoord {
  if (!isRecord(value)) {
    throw new Error(`The stored ${field} must be an object.`);
  }
  return {
    q: readInteger(value.q, `${field}.q`),
    r: readInteger(value.r, `${field}.r`),
  };
}

function readBoard(value: unknown): IBoardShapeSpec {
  const board = parseJson(value, 'board');
  if (!isRecord(board)) {
    throw new Error('The stored board must be an object.');
  }
  if (board.shape === 'custom' && Array.isArray(board.cells)) {
    return new CustomBoardShape(board.cells.map((cell, index) => readCell(cell, `board.cells.${index}`)));
  }
  if (board.shape === 'radius') {
    return new RadiusBoardShape(
      readCell(board.center, 'board.center'),
      readInteger(board.radius, 'board.radius'),
    );
  }
  throw new Error('The stored board shape is not supported.');
}

function readNumberArray(value: unknown, field: string): number[] {
  if (!Array.isArray(value)) {
    throw new Error(`The stored ${field} must be an array.`);
  }
  return value.map((item, index) => readInteger(item, `${field}.${index}`));
}

function readThreeNumbers(value: unknown, field: string): [number, number, number] {
  const numbers = readNumberArray(value, field);
  if (numbers.length !== 3) {
    throw new Error(`The stored ${field} must contain three values.`);
  }
  return [numbers[0], numbers[1], numbers[2]];
}

function readFitConfig(value: unknown): FitLevelConfig {
  const config = parseJson(value, 'config');
  if (!isRecord(config) || !Array.isArray(config.pieces)) {
    throw new Error('The stored Fit config is invalid.');
  }
  const pieces = config.pieces.map((value, index) => {
    if (!isRecord(value) || !Array.isArray(value.cells)) {
      throw new Error(`The stored fit.pieces.${index} is invalid.`);
    }
    return {
      id: readInteger(value.id, `fit.pieces.${index}.id`),
      cells: value.cells.map((cell, cellIndex) =>
        readCell(cell, `fit.pieces.${index}.cells.${cellIndex}`),
      ),
    };
  });
  return {
    pieces,
    maxMoves: readThreeNumbers(config.maxMoves, 'fit.maxMoves'),
    maxTimeSeconds: readThreeNumbers(config.maxTimeSeconds, 'fit.maxTimeSeconds'),
  };
}

function readSortConfig(value: unknown): SortLevelConfig {
  const config = parseJson(value, 'config');
  if (!isRecord(config) || !Array.isArray(config.colors)) {
    throw new Error('The stored Sort config is invalid.');
  }
  const colors = config.colors.map((color, index) => {
    if (!isColor(color)) {
      throw new Error(`The stored sort.colors.${index} is invalid.`);
    }
    return color;
  });
  const stacksValue = config.initialStacks ?? [];
  if (!Array.isArray(stacksValue)) {
    throw new Error('The stored sort.initialStacks must be an array.');
  }
  const initialStacks = stacksValue.map((value, index) => {
    if (!isRecord(value) || !Array.isArray(value.colors)) {
      throw new Error(`The stored sort.initialStacks.${index} is invalid.`);
    }
    const stackColors = value.colors.map((color, colorIndex) => {
      if (!isColor(color)) {
        throw new Error(`The stored sort.initialStacks.${index}.colors.${colorIndex} is invalid.`);
      }
      return color;
    });
    return {
      cell: readCell(value.cell, `sort.initialStacks.${index}.cell`),
      colors: stackColors,
    };
  });
  return {
    goalsTarget: readInteger(config.goalsTarget, 'sort.goalsTarget'),
    seed: readInteger(config.seed, 'sort.seed'),
    colors,
    initialStacks,
  };
}

export class SQLLevelRepositoryAdapter implements ILevelRepository {
  constructor(private readonly db: ISQLDatabaseClient) {}

  async findByGame(gameId: LevelGameId, updatedSince?: Date): Promise<StoredLevel[]> {
    const rows = updatedSince === undefined
      ? await this.db.query<LevelRow>(
          `SELECT game_id, level_id, level_order, board, config, updated_at
           FROM levels
           WHERE game_id = $1
           ORDER BY level_order`,
          [gameId],
        )
      : await this.db.query<LevelRow>(
          `SELECT game_id, level_id, level_order, board, config, updated_at
           FROM levels
           WHERE game_id = $1 AND updated_at > $2
           ORDER BY level_order`,
          [gameId, updatedSince],
        );
    return rows.map((row) => this.mapLevel(row));
  }

  async findById(gameId: LevelGameId, levelId: number): Promise<StoredLevel | null> {
    const rows = await this.db.query<LevelRow>(
      `SELECT game_id, level_id, level_order, board, config, updated_at
       FROM levels
       WHERE game_id = $1 AND level_id = $2`,
      [gameId, levelId],
    );
    return rows[0] ? this.mapLevel(rows[0]) : null;
  }

  async exists(gameId: LevelGameId, levelId: number): Promise<boolean> {
    const rows = await this.db.query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM levels WHERE game_id = $1 AND level_id = $2
       ) AS exists`,
      [gameId, levelId],
    );
    return rows[0]?.exists ?? false;
  }

  async save<TConfig>(level: StoredLevel<TConfig>): Promise<StoredLevel<TConfig>> {
    const rows = await this.db.query<LevelRow>(
      `INSERT INTO levels (game_id, level_id, level_order, board, config, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)
       ON CONFLICT (game_id, level_id) DO UPDATE SET
         level_order = EXCLUDED.level_order,
         board = EXCLUDED.board,
         config = EXCLUDED.config,
         updated_at = EXCLUDED.updated_at
       RETURNING game_id, level_id, level_order, board, config, updated_at`,
      [
        level.gameId,
        level.levelId,
        level.order,
        JSON.stringify(level.board),
        JSON.stringify(level.config),
        level.updatedAt,
      ],
    );
    const savedRow = rows[0];
    if (!savedRow) {
      throw new Error('The database did not return the saved level.');
    }
    if (savedRow.game_id !== level.gameId || savedRow.level_id !== level.levelId) {
      throw new Error('The database returned a different level than the one being saved.');
    }
    const updatedAt =
      savedRow.updated_at instanceof Date ? savedRow.updated_at : new Date(savedRow.updated_at);
    if (Number.isNaN(updatedAt.getTime())) {
      throw new Error('The database returned an invalid level updated_at timestamp.');
    }
    return new StoredLevel(
      level.gameId,
      level.levelId,
      savedRow.level_order,
      level.board,
      level.config,
      updatedAt,
    );
  }

  private mapLevel(row: LevelRow): StoredLevel {
    if (row.game_id !== 'fit' && row.game_id !== 'sort') {
      throw new Error(`The stored level game '${row.game_id}' is not supported.`);
    }
    const config = row.game_id === 'fit' ? readFitConfig(row.config) : readSortConfig(row.config);
    const updatedAt = row.updated_at instanceof Date ? row.updated_at : new Date(row.updated_at);
    if (Number.isNaN(updatedAt.getTime())) {
      throw new Error('The stored level updated_at timestamp is invalid.');
    }
    return new StoredLevel(
      row.game_id,
      row.level_id,
      row.level_order,
      readBoard(row.board),
      config,
      updatedAt,
    );
  }
}
