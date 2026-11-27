import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { logger } from '@vyapaar/shared';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { rootRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.cors.origin,
      credentials: true
    })
  );
  app.use(express.json({ limit: '2mb' }));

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
        'Credit Notes service request'
      );
    }
    next();
  });

  app.use(rootRouter);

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

  app.use(errorHandler);

  return app;
}
