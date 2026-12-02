import path from 'node:path';
import type { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

export function configureSwagger(app: Express): void {
  const openApiPath = path.resolve(process.cwd(), 'docs', 'openapi.yaml');

  app.get('/api/openapi.yaml', (_request, response, next) => {
    response.type('application/yaml').sendFile(openApiPath, (error) => {
      if (error) {
        next(error);
      }
    });
  });
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(undefined, {
      swaggerOptions: { url: '/api/openapi.yaml' },
    }),
  );
}
