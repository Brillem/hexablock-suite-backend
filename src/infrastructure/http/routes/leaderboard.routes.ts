import { Router, type NextFunction, type Request, type Response } from 'express';
import type { LeaderboardController } from '../../../adapters/controllers/LeaderboardController.js';
import { UnauthorizedError } from '../../../domain/errors/UnauthorizedError.js';
import { ValidationError } from '../../../domain/errors/ValidationError.js';
import type { GameId } from '../../../domain/shared/GameTypes.js';
import type { JwtAuthMiddleware } from '../middleware/jwt-auth.js';

function invalid(field: string, message: string): never {
  throw new ValidationError('The request is not valid.', [{ field, message }]);
}

function parseInteger(value: unknown, field: string, minimum: number, maximum?: number): number {
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) {
    invalid(field, 'Must be an integer string.');
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum || (maximum !== undefined && parsed > maximum)) {
    invalid(field, maximum === undefined
      ? `Must be an integer greater than or equal to ${minimum}.`
      : `Must be an integer between ${minimum} and ${maximum}.`);
  }
  return parsed;
}

function gameIdAt(value: unknown): GameId {
  if (value !== 'lines' && value !== 'fit' && value !== 'sort' && value !== 'merge') {
    invalid('gameId', 'Must be lines, fit, sort, or merge.');
  }
  return value;
}

function handle(
  controller: LeaderboardController,
): (request: Request, response: Response, next: NextFunction) => void {
  return (request, response, next) => {
    void (async () => {
      try {
        const principal = request.authPrincipal;
        if (principal === null) throw new UnauthorizedError();
        const gameId = gameIdAt(request.params.gameId);
        const allowed = gameId === 'fit' || gameId === 'sort'
          ? ['levelId', 'limit', 'offset']
          : ['limit', 'offset'];
        const query = request.query as Record<string, unknown>;
        if (Object.keys(query).some((key) => !allowed.includes(key))) {
          invalid('query', 'Contains a property that is not allowed.');
        }
        let levelId: number | undefined;
        if (gameId === 'fit' || gameId === 'sort') {
          levelId = parseInteger(query.levelId, 'levelId', 1);
        } else if (query.levelId !== undefined) {
          invalid('levelId', 'Is not allowed for lines and merge.');
        }
        const limit = query.limit === undefined ? 20 : parseInteger(query.limit, 'limit', 1, 100);
        const offset = query.offset === undefined ? 0 : parseInteger(query.offset, 'offset', 0);
        response.json(await controller.getLeaderboard(gameId, levelId, limit, offset, principal));
      } catch (error) {
        next(error);
      }
    })();
  };
}

export function createLeaderboardRoutes(
  controller: LeaderboardController,
  authMiddleware: JwtAuthMiddleware,
): Router {
  const router = Router();
  router.get('/leaderboard/:gameId', authMiddleware.extractPrincipal, handle(controller));
  return router;
}
