import { Router } from 'express';
import { paymentRoutes } from './payment.routes.js';
import { healthRouter } from './health.routes.js';
import { openApiSpec } from '../utils/openapi-spec.js';

export const rootRouter = Router();

rootRouter.use(healthRouter);

rootRouter.get('/api/v1/payments/docs/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

rootRouter.use('/api/v1/payments', paymentRoutes);
