import { Router } from 'express';
import { sequelize } from '../config/database.js';
import { getRabbitMQChannel } from '../config/messaging.js';
import { redisClient } from '../config/redis.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'payments-service',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    memory: process.memoryUsage()
  });
});

healthRouter.get('/ready', async (_req, res) => {
  let dbOk = false;
  try {
    await sequelize.authenticate();
    dbOk = true;
  } catch (_e) {
    dbOk = false;
  }

  const mqOk = Boolean(getRabbitMQChannel());
  const redisOk = Boolean(redisClient);

  const ready = dbOk;

  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'degraded',
    service: 'payments-service',
    ready,
    checks: {
      database: dbOk ? 'healthy' : 'unhealthy',
      messaging: mqOk ? 'connected' : 'standby',
      cache: redisOk ? 'ready' : 'standby'
    }
  });
});
