import { Router } from 'express';
import { sequelize } from '../config/database.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'reconciliation-service',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version
  });
});

healthRoutes.get('/ready', async (_req, res) => {
  let dbStatus = 'ok';
  try {
    await sequelize.authenticate();
  } catch (err) {
    dbStatus = 'degraded';
  }

  const isReady = dbStatus === 'ok';
  return res.status(isReady ? 200 : 503).json({
    status: isReady ? 'ready' : 'not_ready',
    service: 'reconciliation-service',
    timestamp: new Date().toISOString(),
    checks: {
      database: dbStatus
    }
  });
});
