import { Router } from 'express';
import { sequelize } from '../config/database.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (_req, res) => {
  return res.status(200).json({
    status: 'ok',
    service: 'collections-service',
    timestamp: new Date().toISOString()
  });
});

healthRoutes.get('/ready', async (_req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      status: 'ready',
      service: 'collections-service',
      checks: {
        database: 'connected'
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(503).json({
      status: 'unready',
      service: 'collections-service',
      checks: {
        database: 'disconnected',
        error: err.message
      },
      timestamp: new Date().toISOString()
    });
  }
});
