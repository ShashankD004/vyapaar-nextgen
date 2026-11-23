import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { logger } from '@vyapaar/shared';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.routes.js';
import communicationsRoutes from './routes/index.js';
import { getOpenApiSpec } from './utils/openapi-spec.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigin.split(','),
      credentials: true
    })
  );

  // Preserve rawBody for HMAC webhook verification
  app.use(
    express.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString();
      }
    })
  );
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
        'Communications service request'
      );
    }
    next();
  });

  // Health and readiness probes
  app.use(healthRoutes);

  // OpenAPI specs
  app.get('/api/v1/communications/docs/openapi.json', (_req, res) => {
    res.json(getOpenApiSpec());
  });
  app.get('/docs/openapi.json', (_req, res) => {
    res.json(getOpenApiSpec());
  });

  // Base routing
  app.use('/api/v1/communications', communicationsRoutes);

  // Error handling middleware
  app.use(errorHandler);

  return app;
}
