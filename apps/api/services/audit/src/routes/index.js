import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { auditRouter } from './audit.routes.js';
import { openApiSpec } from '../utils/openapi-spec.js';

export const rootRouter = Router();

// Health endpoints
rootRouter.use(healthRouter);

// OpenAPI Spec
rootRouter.get('/api/v1/audit/docs/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

// Audit routes
rootRouter.use('/api/v1/audit', auditRouter);
