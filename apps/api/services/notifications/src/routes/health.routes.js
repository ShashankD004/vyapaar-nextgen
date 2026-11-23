import { Router } from 'express';
import { sequelize } from '../config/database.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'notification-service',
    timestamp: new Date().toISOString()
  });
});

healthRouter.get('/ready', async (_req, res) => {
  try {
    await sequelize.authenticate();
    res.json({
      status: 'ready',
      service: 'notification-service',
      checks: { database: 'connected' }
    });
  } catch (err) {
    res.status(503).json({
      status: 'not_ready',
      service: 'notification-service',
      error: err.message
    });
  }
});
