import { Router } from 'express';
import type { HealthController } from '../../../adapters/controllers/HealthController.js';

export function createHealthRoutes(controller: HealthController): Router {
  const router = Router();

  router.get('/health', async (_request, response) => {
    const health = await controller.getHealth();
    response.status(200).json(health);
  });

  return router;
}
