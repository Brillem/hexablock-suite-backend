import express from 'express';
import type { HealthController } from '../../adapters/controllers/HealthController.js';
import type { ILoggerPort } from '../../application/ports/ILoggerPort.js';
import { ConsoleLogger } from '../drivers/ConsoleLogger.js';
import { createErrorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { createHealthRoutes } from './routes/health.routes.js';
import { configureSwagger } from './swagger.js';

export function createApp(
  healthController: HealthController,
  logger: ILoggerPort = new ConsoleLogger(),
): express.Express {
  const app = express();

  app.use(express.json());
  app.use(createHealthRoutes(healthController));
  configureSwagger(app);
  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
