import { Router } from 'express';
import { sequelize } from '../config/database.js';
import { getRedisClient } from '../config/redis.js';

const router = Router();

router.get('/health', (_req, res) => {
  return res.status(200).json({
    status: 'ok',
    service: 'communications-service',
    timestamp: new Date().toISOString()
  });
});

router.get('/ready', async (_req, res) => {
  try {
    await sequelize.authenticate();
    const redis = getRedisClient();
    await redis.ping();

    return res.status(200).json({
      status: 'ready',
      service: 'communications-service',
      checks: {
        database: 'ok',
        redis: 'ok'
      }
    });
  } catch (err) {
    return res.status(503).json({
      status: 'degraded',
      service: 'communications-service',
      error: err.message
    });
  }
});

export default router;
