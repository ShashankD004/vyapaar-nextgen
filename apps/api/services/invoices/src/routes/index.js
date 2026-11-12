import { Router } from 'express';
import { sequelize } from '../config/database.js';
import { getRabbitMQChannel } from '../config/messaging.js';
import { isRedisAvailable } from '../config/redis.js';
import { invoiceOpenApiSpec } from '../utils/openapi-spec.js';
import { invoiceRouter } from './invoice.routes.js';

export const rootRouter = Router();

rootRouter.get('/health', async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    await sequelize.authenticate();
    dbStatus = 'connected';
  } catch (_err) {
    dbStatus = 'error';
  }

  const healthy = dbStatus === 'connected';
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'invoice-service',
    status: healthy ? 'healthy' : 'unhealthy',
    dependencies: {
      database: dbStatus,
      redis: isRedisAvailable() ? 'connected' : 'degraded_in_memory',
      rabbitmq: getRabbitMQChannel() ? 'connected' : 'offline'
    },
    timestamp: new Date().toISOString()
  });
});

rootRouter.get('/docs/openapi.json', (_req, res) => {
  res.status(200).json(invoiceOpenApiSpec);
});

rootRouter.use('/api/v1/invoices', invoiceRouter);
