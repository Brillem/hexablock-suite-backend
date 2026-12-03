import express from 'express';
import type { HealthController } from '../../adapters/controllers/HealthController.js';
import type { ILoggerPort } from '../../application/ports/ILoggerPort.js';
import { ConsoleLogger } from '../drivers/ConsoleLogger.js';
import { createErrorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { createHealthRoutes } from './routes/health.routes.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { configureSwagger } from './swagger.js';
import type { AuthController } from '../../adapters/controllers/AuthController.js';

export function createApp(
  healthController: HealthController,
  logger: ILoggerPort = new ConsoleLogger(),
  authController?: AuthController,
): express.Express {
  const app = express();

  app.use(express.json());
  app.use(createHealthRoutes(healthController));
  if (authController) {
    app.use(createAuthRoutes(authController));
  }
  configureSwagger(app);
  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
