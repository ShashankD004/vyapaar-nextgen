import { Router } from 'express';
import { config } from '../config/index.js';

export const healthRouter = Router();

healthRouter.get('/health', (req, res) => {
  const memory = process.memoryUsage();
  const uptimeSeconds = Math.floor(process.uptime());

  res.status(200).json({
    status: 'ok',
    service: config.serviceName,
    version: config.version,
    environment: config.env,
    timestamp: new Date().toISOString(),
    uptimeSeconds,
    nodeVersion: process.version,
    memory: {
      heapUsedMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
      heapTotalMb: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
      rssMb: Math.round((memory.rss / 1024 / 1024) * 100) / 100
    }
  });
});

