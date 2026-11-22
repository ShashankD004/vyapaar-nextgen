import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { logger } from '@vyapaar/shared';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.routes.js';
import { apiRouter } from './routes/index.js';
import { openApiSpec } from './utils/openapi-spec.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.cors.origin,
      credentials: true
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use((req, res, next) => {
    const correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
    req.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);
    next();
  });

  app.use((req, _res, next) => {
    if (req.path !== '/health') {
      logger.debug(
        { method: req.method, path: req.originalUrl, correlationId: req.correlationId },
        'Reconciliation service request'
      );
    }
    next();
  });

  // Health and probes
  app.use(healthRoutes);

  // OpenAPI docs
  app.get('/api/v1/reconciliation/docs/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.get('/docs/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });

  // Mount API router under both standard prefix and root
  app.use('/api/v1/reconciliation', apiRouter);
  app.use(apiRouter);

  // 404 Handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.originalUrl} not found`,
        statusCode: 404,
        correlationId: req.correlationId
      }
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
