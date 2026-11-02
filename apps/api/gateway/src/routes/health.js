import { Router } from 'express';
import { config } from '../config/index.js';
import { checkGatewayReadiness } from '../utils/readiness.js';

export const healthRouter = Router();

/**
 * GET /health
 * Liveness probe: returns basic service operational info.
 */
healthRouter.get('/health', (req, res) => {
  const memory = process.memoryUsage();

  res.status(200).json({
    status: 'ok',
    service: config.serviceName,
    version: config.version,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    memory: {
      heapUsedMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
      heapTotalMb: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
      rssMb: Math.round((memory.rss / 1024 / 1024) * 100) / 100
    }
  });
});

/**
 * GET /ready
 * Readiness probe: verifies gateway runtime health and dependency state.
 */
healthRouter.get('/ready', async (req, res) => {
  const readiness = await checkGatewayReadiness();
  const statusCode = readiness.ready ? 200 : 503;
  res.status(statusCode).json(readiness);
});
