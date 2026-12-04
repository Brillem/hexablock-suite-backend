import { Router, type NextFunction, type Request, type Response } from 'express';
import type { LevelController } from '../../../adapters/controllers/LevelController.js';
import type {
  AxialCoordDto,
  BoardDto,
  FitConfigDto,
  LevelRequestDto,
  SortConfigDto,
} from '../../../adapters/dtos/LevelRequestDto.js';
import { isColor } from '../../../domain/levels/Color.js';
import { ValidationError } from '../../../domain/errors/ValidationError.js';
import type { LevelGameId } from '../../../domain/shared/GameTypes.js';
import type { JwtAuthMiddleware } from '../middleware/jwt-auth.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(field: string, message: string): never {
  throw new ValidationError('The request is not valid.', [{ field, message }]);
}

function objectAt(value: unknown, field: string, allowed?: readonly string[]): Record<string, unknown> {
  if (!isRecord(value)) {
    invalid(field, 'Must be a JSON object.');
  }
  if (allowed) {
    const unexpected = Object.keys(value).find((key) => !allowed.includes(key));
    if (unexpected !== undefined) {
      invalid(`${field}.${unexpected}`, 'Is not allowed.');
    }
  }
  return value;
}

function integerAt(value: unknown, field: string, minimum?: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || (minimum !== undefined && value < minimum)) {
    invalid(field, minimum === undefined ? 'Must be an integer.' : `Must be an integer greater than or equal to ${minimum}.`);
  }
  return value;
}

function coordinateAt(value: unknown, field: string): AxialCoordDto {
  const coordinate = objectAt(value, field, ['q', 'r']);
  return {
    q: integerAt(coordinate.q, `${field}.q`),
    r: integerAt(coordinate.r, `${field}.r`),
  };
}

function boardAt(value: unknown): BoardDto {
  const board = objectAt(value, 'board');
  if (board.shape === 'custom') {
    const custom = objectAt(value, 'board', ['shape', 'cells']);
    if (!Array.isArray(custom.cells) || custom.cells.length < 1) {
      invalid('board.cells', 'Must contain at least one cell.');
    }
    return {
      shape: 'custom',
      cells: custom.cells.map((cell, index) => coordinateAt(cell, `board.cells.${index}`)),
    };
  }
  if (board.shape === 'radius') {
    const radius = objectAt(value, 'board', ['shape', 'center', 'radius']);
    return {
      shape: 'radius',
      center: coordinateAt(radius.center, 'board.center'),
      radius: integerAt(radius.radius, 'board.radius', 1),
    };
  }
  invalid('board.shape', 'Must be radius or custom.');
}

function numericTuple(value: unknown, field: string): [number, number, number] {
  if (!Array.isArray(value) || value.length !== 3) {
    invalid(field, 'Must contain exactly 3 values.');
  }
  return [
    integerAt(value[0], `${field}.0`, 1),
    integerAt(value[1], `${field}.1`, 1),
    integerAt(value[2], `${field}.2`, 1),
  ];
}

function fitAt(value: unknown): FitConfigDto {
  const fit = objectAt(value, 'fit', ['pieces', 'scoring']);
  if (!Array.isArray(fit.pieces) || fit.pieces.length < 1) {
    invalid('fit.pieces', 'Must contain at least one piece.');
  }
  const pieces = fit.pieces.map((value, index) => {
    const field = `fit.pieces.${index}`;
    const piece = objectAt(value, field, ['id', 'cells']);
    if (!Array.isArray(piece.cells) || piece.cells.length < 1) {
      invalid(`${field}.cells`, 'Must contain at least one cell.');
    }
    return {
      id: integerAt(piece.id, `${field}.id`, 1),
      cells: piece.cells.map((cell, cellIndex) =>
        coordinateAt(cell, `${field}.cells.${cellIndex}`),
      ),
    };
  });
  const scoring = objectAt(fit.scoring, 'fit.scoring', ['maxMoves', 'maxTimeSeconds']);
  return {
    pieces,
    scoring: {
      maxMoves: numericTuple(scoring.maxMoves, 'fit.scoring.maxMoves'),
      maxTimeSeconds: numericTuple(scoring.maxTimeSeconds, 'fit.scoring.maxTimeSeconds'),
    },
  };
}

function sortAt(value: unknown): SortConfigDto {
  const sort = objectAt(value, 'sort', ['goalsTarget', 'seed', 'colors', 'initialStacks']);
  if (!Array.isArray(sort.colors) || sort.colors.length < 2) {
    invalid('sort.colors', 'Must contain at least 2 colors.');
  }
  const colors = sort.colors.map((color, index) => {
    if (!isColor(color)) {
      invalid(`sort.colors.${index}`, 'Must be one of red, blue, green, yellow, purple, or orange.');
    }
    return color;
  });
  const config: SortConfigDto = {
    goalsTarget: integerAt(sort.goalsTarget, 'sort.goalsTarget', 1),
    seed: integerAt(sort.seed, 'sort.seed'),
    colors,
  };
  if (sort.initialStacks !== undefined) {
    if (!Array.isArray(sort.initialStacks)) {
      invalid('sort.initialStacks', 'Must be an array.');
    }
    config.initialStacks = sort.initialStacks.map((value, index) => {
      const field = `sort.initialStacks.${index}`;
      const stack = objectAt(value, field, ['cell', 'colors']);
      if (!Array.isArray(stack.colors) || stack.colors.length < 1 || stack.colors.length > 10) {
        invalid(`${field}.colors`, 'Must contain between 1 and 10 colors.');
      }
      const stackColors = stack.colors.map((color, colorIndex) => {
        if (!isColor(color)) {
          invalid(`${field}.colors.${colorIndex}`, 'Must be one of red, blue, green, yellow, purple, or orange.');
        }
        return color;
      });
      return {
        cell: coordinateAt(stack.cell, `${field}.cell`),
        colors: stackColors,
      };
    });
  }
  return config;
}

function levelRequestAt(value: unknown): LevelRequestDto {
  const input = objectAt(value, 'body');
  const schemaVersion = integerAt(input.schemaVersion, 'schemaVersion');
  if (schemaVersion !== 1) {
    invalid('schemaVersion', 'Must be 1.');
  }
  if (input.gameId !== 'fit' && input.gameId !== 'sort') {
    invalid('gameId', 'Must be fit or sort.');
  }
  const common = {
    schemaVersion: 1 as const,
    levelId: integerAt(input.levelId, 'levelId', 1),
    order: integerAt(input.order, 'order', 1),
    board: boardAt(input.board),
  };
  if (input.gameId === 'fit') {
    if (input.sort !== undefined) {
      invalid('sort', 'Must not be included in a Fit level.');
    }
    return { ...common, gameId: 'fit', fit: fitAt(input.fit) };
  }
  if (input.fit !== undefined) {
    invalid('fit', 'Must not be included in a Sort level.');
  }
  return { ...common, gameId: 'sort', sort: sortAt(input.sort) };
}

function gameIdAt(value: string): LevelGameId {
  if (value !== 'fit' && value !== 'sort') {
    invalid('gameId', 'Must be fit or sort.');
  }
  return value;
}

function levelIdAt(value: string): number {
  if (!/^[0-9]+$/.test(value)) {
    invalid('levelId', 'Must be a positive integer.');
  }
  const levelId = Number(value);
  if (!Number.isSafeInteger(levelId) || levelId < 1) {
    invalid('levelId', 'Must be a positive integer.');
  }
  return levelId;
}

function isDateTime(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) {
    return false;
  }
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, , offsetHourText, offsetMinuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth
    && hour <= 23 && minute <= 59 && second <= 59
    && (offsetHourText === undefined
      || (Number(offsetHourText) <= 23 && Number(offsetMinuteText) <= 59));
}

function updatedSinceAt(request: Request): string | undefined {
  const value = request.query.updatedSince;
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string' || !isDateTime(value)) {
    invalid('updatedSince', 'Must be a valid date-time.');
  }
  return value;
}

function handle(
  controller: LevelController,
  action: 'listByGame' | 'getOne' | 'put',
): (request: Request, response: Response, next: NextFunction) => void {
  return (request, response, next) => {
    void (async () => {
      try {
        const gameIdParam = request.params.gameId;
        if (typeof gameIdParam !== 'string') {
          invalid('gameId', 'Must be fit or sort.');
        }
        const gameId = gameIdAt(gameIdParam);
        if (action === 'listByGame') {
          response.json(await controller.listByGame(gameId, updatedSinceAt(request)));
          return;
        }
        const levelIdParam = request.params.levelId;
        if (typeof levelIdParam !== 'string') {
          invalid('levelId', 'Must be a positive integer.');
        }
        const levelId = levelIdAt(levelIdParam);
        if (action === 'getOne') {
          response.json(await controller.getOne(gameId, levelId));
          return;
        }
        const dto = levelRequestAt(request.body);
        const result = await controller.put(gameId, levelId, dto, request.authPrincipal);
        response.status(result.created ? 201 : 200).json(result.dto);
      } catch (error) {
        next(error);
      }
    })();
  };
}

export function createLevelsRoutes(
  controller: LevelController,
  authMiddleware: JwtAuthMiddleware,
): Router {
  const router = Router();
  router.get('/levels/:gameId', handle(controller, 'listByGame'));
  router.get('/levels/:gameId/:levelId', handle(controller, 'getOne'));
  router.put(
    '/levels/:gameId/:levelId',
    authMiddleware.extractPrincipal,
    handle(controller, 'put'),
  );
  return router;
}
