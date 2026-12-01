import express from 'express';
import type { HealthController } from '../../adapters/controllers/HealthController.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { createHealthRoutes } from './routes/health.routes.js';
import { configureSwagger } from './swagger.js';

export function createApp(healthController: HealthController): express.Express {
  const app = express();

  app.use(express.json());
  app.use(createHealthRoutes(healthController));
  configureSwagger(app);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
