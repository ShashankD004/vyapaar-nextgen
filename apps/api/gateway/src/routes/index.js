import { Router } from 'express';
import { healthRouter } from './health.js';
import { apiV1Router } from './api-v1.js';
import { docsRouter } from './docs.js';
import { config } from '../config/index.js';

export const rootRouter = Router();

// Root metadata route
rootRouter.get('/', (req, res) => {
  res.status(200).json({
    name: 'Vyapaar NextGEN API Gateway',
    version: config.version,
    status: 'operational',
    health: '/health',
    readiness: '/ready',
    api: '/api/v1',
    documentation: '/api/v1/docs'
  });
});

// System health routes
rootRouter.use('/', healthRouter);

// Documentation routes
rootRouter.use('/api/v1/docs', docsRouter);

// API v1 routes
rootRouter.use('/api/v1', apiV1Router);
