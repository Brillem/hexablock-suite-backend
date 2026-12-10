import express from 'express';
import type { HealthController } from '../../adapters/controllers/HealthController.js';
import type { ILoggerPort } from '../../application/ports/ILoggerPort.js';
import { ConsoleLogger } from '../drivers/ConsoleLogger.js';
import { createCorsMiddleware } from './middleware/cors.js';
import { createErrorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { createHealthRoutes } from './routes/health.routes.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { configureSwagger } from './swagger.js';
import type { AuthController } from '../../adapters/controllers/AuthController.js';
import type { LevelController } from '../../adapters/controllers/LevelController.js';
import type { JwtAuthMiddleware } from './middleware/jwt-auth.js';
import { createLevelsRoutes } from './routes/levels.routes.js';
import type { ProgressController } from '../../adapters/controllers/ProgressController.js';
import { createProgressRoutes } from './routes/progress.routes.js';
import type { LeaderboardController } from '../../adapters/controllers/LeaderboardController.js';
import { createLeaderboardRoutes } from './routes/leaderboard.routes.js';

export function createApp(
  healthController: HealthController,
  logger: ILoggerPort = new ConsoleLogger(),
  authController?: AuthController,
  levelController?: LevelController,
  levelAuthMiddleware?: JwtAuthMiddleware,
  progressController?: ProgressController,
  leaderboardController?: LeaderboardController,
  corsOrigin: string | readonly string[] = '*',
): express.Express {
  const app = express();

  app.use(createCorsMiddleware(corsOrigin));
  app.use(express.json());
  app.use(createHealthRoutes(healthController));
  if (authController) {
    app.use(createAuthRoutes(authController));
  }
  if (levelController && levelAuthMiddleware) {
    app.use(createLevelsRoutes(levelController, levelAuthMiddleware));
  }
  if (progressController && levelAuthMiddleware) {
    app.use(createProgressRoutes(progressController, levelAuthMiddleware));
  }
  if (leaderboardController && levelAuthMiddleware) {
    app.use(createLeaderboardRoutes(leaderboardController, levelAuthMiddleware));
  }
  configureSwagger(app);
  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
