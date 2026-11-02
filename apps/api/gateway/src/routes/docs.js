import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from '../utils/openapi-spec.js';

export const docsRouter = Router();

// Raw OpenAPI JSON specification
docsRouter.get('/openapi.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(openApiSpec);
});

// Swagger UI Explorer
docsRouter.use('/', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'Vyapaar NextGEN — API Gateway Docs'
}));
