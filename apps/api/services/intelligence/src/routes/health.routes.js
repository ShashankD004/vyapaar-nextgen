import { Router } from 'express';
import { sequelize } from '../config/database.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'intelligence-service',
    version: '0.1.0',
    timestamp: new Date().toISOString()
  });
});

healthRoutes.get('/ready', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      status: 'unavailable',
      database: 'disconnected',
      error: err.message
    });
  }
});
