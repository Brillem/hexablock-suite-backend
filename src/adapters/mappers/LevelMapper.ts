import type { AuthPrincipal } from '../../application/security/AuthPrincipal.js';
import type { PutLevelCommand } from '../../application/use-cases/PutLevelCommand.js';
import { ValidationError } from '../../domain/errors/ValidationError.js';
import type { FitLevelConfig } from '../../domain/levels/FitLevelConfig.js';
import type { IBoardShapeSpec } from '../../domain/levels/IBoardShapeSpec.js';
import type { SortLevelConfig } from '../../domain/levels/SortLevelConfig.js';
import type { StoredLevel } from '../../domain/levels/StoredLevel.js';
import type { LevelGameId } from '../../domain/shared/GameTypes.js';
import { CustomBoardShape } from '../../domain/levels/CustomBoardShape.js';
import { RadiusBoardShape } from '../../domain/levels/RadiusBoardShape.js';
import type {
  BoardDto,
  FitConfigDto,
  LevelRequestDto,
  SortConfigDto,
} from '../dtos/LevelRequestDto.js';
import type { StoredLevelResponseDto } from '../dtos/StoredLevelResponseDto.js';

function isFitConfig(
  config: FitLevelConfig | SortLevelConfig,
): config is FitLevelConfig {
  return 'pieces' in config;
}

function isSortConfig(
  config: FitLevelConfig | SortLevelConfig,
): config is SortLevelConfig {
  return 'goalsTarget' in config;
}

function boardFromDto(dto: BoardDto): IBoardShapeSpec {
  if (dto.shape === 'custom') {
    return new CustomBoardShape(dto.cells);
  }
  return new RadiusBoardShape(dto.center, dto.radius);
}

function fitConfigFromDto(dto: FitConfigDto): FitLevelConfig {
  return {
    pieces: dto.pieces,
    maxMoves: dto.scoring.maxMoves,
    maxTimeSeconds: dto.scoring.maxTimeSeconds,
  };
}

function sortConfigFromDto(dto: SortConfigDto): SortLevelConfig {
  return {
    goalsTarget: dto.goalsTarget,
    seed: dto.seed,
    colors: dto.colors,
    initialStacks: dto.initialStacks ?? [],
  };
}

function boardToDto(board: IBoardShapeSpec): BoardDto {
  if (board.shape === 'custom') {
    return { shape: 'custom', cells: board.getCells() };
  }
  if (!(board instanceof RadiusBoardShape)) {
    throw new Error('A radius board must provide its center and radius.');
  }
  return {
    shape: 'radius',
    center: { q: board.center.q, r: board.center.r },
    radius: board.radius,
  };
}

export class LevelMapper {
  static toPutCommand(
    gameId: LevelGameId,
    levelId: number,
    dto: LevelRequestDto,
    principal: AuthPrincipal | null,
  ): PutLevelCommand<FitLevelConfig | SortLevelConfig> {
    const details: Array<{ field: string; message: string }> = [];
    if (dto.schemaVersion !== 1) {
      details.push({ field: 'schemaVersion', message: 'Must be 1.' });
    }
    if (dto.gameId !== gameId) {
      details.push({ field: 'gameId', message: 'Must match the gameId in the path.' });
    }
    if (dto.levelId !== levelId) {
      details.push({ field: 'levelId', message: 'Must match the levelId in the path.' });
    }
    if (details.length > 0) {
      throw new ValidationError('The request is not valid.', details);
    }

    if (dto.gameId === 'fit') {
      return {
        authContext: principal,
        gameId: dto.gameId,
        levelId: dto.levelId,
        order: dto.order,
        board: boardFromDto(dto.board),
        config: fitConfigFromDto(dto.fit),
      };
    }
    return {
      authContext: principal,
      gameId: dto.gameId,
      levelId: dto.levelId,
      order: dto.order,
      board: boardFromDto(dto.board),
      config: sortConfigFromDto(dto.sort),
    };
  }

  static toResponse(level: StoredLevel): StoredLevelResponseDto {
    const common = {
      schemaVersion: 1 as const,
      levelId: level.levelId,
      order: level.order,
      board: boardToDto(level.board),
      updatedAt: level.updatedAt.toISOString(),
    };
    if (level.gameId === 'fit' && isFitConfig(level.config)) {
      return {
        ...common,
        gameId: 'fit',
        fit: {
          pieces: level.config.pieces,
          scoring: {
            maxMoves: [
              level.config.maxMoves[0],
              level.config.maxMoves[1],
              level.config.maxMoves[2],
            ],
            maxTimeSeconds: [
              level.config.maxTimeSeconds[0],
              level.config.maxTimeSeconds[1],
              level.config.maxTimeSeconds[2],
            ],
          },
        },
      };
    }
    if (level.gameId === 'sort' && isSortConfig(level.config)) {
      return {
        ...common,
        gameId: 'sort',
        sort: {
          goalsTarget: level.config.goalsTarget,
          seed: level.config.seed,
          colors: level.config.colors,
          initialStacks: level.config.initialStacks,
        },
      };
    }
    throw new Error(`The stored config does not match game '${level.gameId}'.`);
  }
}
