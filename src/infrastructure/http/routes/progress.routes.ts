import { Router, type NextFunction, type Request, type Response } from 'express';
import type { ProgressController } from '../../../adapters/controllers/ProgressController.js';
import type { ProgressEntryDto } from '../../../adapters/dtos/ProgressEntryDto.js';
import { UnauthorizedError } from '../../../domain/errors/UnauthorizedError.js';
import { ValidationError } from '../../../domain/errors/ValidationError.js';
import type { GameId } from '../../../domain/shared/GameTypes.js';
import type { JwtAuthMiddleware } from '../middleware/jwt-auth.js';

function invalid(field: string, message: string): never {
  throw new ValidationError('The request is not valid.', [{ field, message }]);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function gameIdAt(value: string): GameId {
  if (value !== 'lines' && value !== 'fit' && value !== 'sort' && value !== 'merge') {
    invalid('gameId', 'Must be lines, fit, sort, or merge.');
  }
  return value;
}

function entriesAt(value: unknown): ProgressEntryDto[] {
  if (!isRecord(value) || Object.keys(value).some((key) => key !== 'entries')) {
    invalid('body', 'Must be an object containing entries.');
  }
  if (!Array.isArray(value.entries) || value.entries.length < 1 || value.entries.length > 100) {
    invalid('entries', 'Must contain between 1 and 100 entries.');
  }
  return value.entries.map((entry, index) => {
    const field = `entries.${index}`;
    if (!isRecord(entry) || typeof entry.type !== 'string') {
      invalid(field, 'Must be a valid progress entry.');
    }
    if (entry.type === 'score') {
      if (Object.keys(entry).some((key) => !['type', 'points', 'bestTile'].includes(key))) {
        invalid(field, 'Contains a property that is not allowed.');
      }
      if (typeof entry.points !== 'number' || !Number.isInteger(entry.points) || entry.points < 0) {
        invalid(`${field}.points`, 'Must be an integer greater than or equal to 0.');
      }
      if (entry.bestTile === undefined) {
        return { type: 'score', points: entry.points };
      }
      if (typeof entry.bestTile !== 'number' || !Number.isInteger(entry.bestTile) || entry.bestTile < 2) {
        invalid(`${field}.bestTile`, 'Must be an integer greater than or equal to 2.');
      }
      return { type: 'score', points: entry.points, bestTile: entry.bestTile };
    }
    if (entry.type === 'levelRated') {
      if (Object.keys(entry).some((key) => !['type', 'levelId', 'stars'].includes(key))) {
        invalid(field, 'Contains a property that is not allowed.');
      }
      if (typeof entry.levelId !== 'number' || !Number.isInteger(entry.levelId) || entry.levelId < 1) {
        invalid(`${field}.levelId`, 'Must be an integer greater than or equal to 1.');
      }
      if (typeof entry.stars !== 'number' || !Number.isInteger(entry.stars)
        || entry.stars < 1 || entry.stars > 3) {
        invalid(`${field}.stars`, 'Must be an integer between 1 and 3.');
      }
      return { type: 'levelRated', levelId: entry.levelId, stars: entry.stars };
    }
    if (entry.type === 'levelCompleted') {
      if (Object.keys(entry).some((key) => !['type', 'levelId', 'moves'].includes(key))) {
        invalid(field, 'Contains a property that is not allowed.');
      }
      if (typeof entry.levelId !== 'number' || !Number.isInteger(entry.levelId) || entry.levelId < 1) {
        invalid(`${field}.levelId`, 'Must be an integer greater than or equal to 1.');
      }
      if (typeof entry.moves !== 'number' || !Number.isInteger(entry.moves) || entry.moves < 1) {
        invalid(`${field}.moves`, 'Must be an integer greater than or equal to 1.');
      }
      return { type: 'levelCompleted', levelId: entry.levelId, moves: entry.moves };
    }
    invalid(`${field}.type`, 'Must be score, levelRated, or levelCompleted.');
  });
}

function handle(
  controller: ProgressController,
  action: 'all' | 'game' | 'sync',
): (request: Request, response: Response, next: NextFunction) => void {
  return (request, response, next) => {
    void (async () => {
      try {
        const principal = request.authPrincipal;
        if (principal === null) {
          throw new UnauthorizedError();
        }
        if (action === 'all') {
          response.json(await controller.getAll(principal));
          return;
        }
        const gameIdParam = request.params.gameId;
        if (typeof gameIdParam !== 'string') {
          invalid('gameId', 'Must be lines, fit, sort, or merge.');
        }
        const gameId = gameIdAt(gameIdParam);
        if (action === 'game') {
          response.json(await controller.getGame(gameId, principal));
          return;
        }
        response.json(await controller.sync(gameId, entriesAt(request.body), principal));
      } catch (error) {
        next(error);
      }
    })();
  };
}

export function createProgressRoutes(
  controller: ProgressController,
  authMiddleware: JwtAuthMiddleware,
): Router {
  const router = Router();
  router.get('/progress', authMiddleware.extractPrincipal, handle(controller, 'all'));
  router.get('/progress/:gameId', authMiddleware.extractPrincipal, handle(controller, 'game'));
  router.post(
    '/progress/:gameId/entries',
    authMiddleware.extractPrincipal,
    handle(controller, 'sync'),
  );
  return router;
}
