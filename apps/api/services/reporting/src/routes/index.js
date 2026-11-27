import { Router } from 'express';
import { sequelize } from '../config/database.js';
import { reportingOpenApiSpec } from '../utils/openapi-spec.js';
import { reportRouter } from './report.routes.js';

export const rootRouter = Router();

rootRouter.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'reporting-service', timestamp: new Date().toISOString() });
});

rootRouter.get('/ready', async (_req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({ status: 'ready', service: 'reporting-service', checks: { database: 'ok' } });
  } catch (err) {
    return res.status(503).json({ status: 'not_ready', service: 'reporting-service', checks: { database: err.message } });
  }
});

rootRouter.get('/api/v1/reports/docs/openapi.json', (_req, res) => {
  res.status(200).json(reportingOpenApiSpec);
});

rootRouter.use('/api/v1/reports', reportRouter);
rootRouter.use('/api/v1/reporting', reportRouter);
