import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { notificationsRouter } from './notifications.routes.js';
import { openApiSpec } from '../utils/openapi-spec.js';

export const rootRouter = Router();

rootRouter.use(healthRouter);

rootRouter.get('/api/v1/notifications/docs/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

rootRouter.use('/api/v1/notifications', notificationsRouter);
