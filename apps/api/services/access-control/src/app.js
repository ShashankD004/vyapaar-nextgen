import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import pino from 'pino';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { config } from './config/env.js';
import apiRoutes from './routes/index.js';
import { openApiSpec } from './utils/openapi-spec.js';
import { errorHandler } from './middleware/errorHandler.js';
import { NotFoundError } from '@vyapaar/shared';

export const logger = pino({
  name: config.serviceName,
  level: config.isTest ? 'silent' : config.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie'
    ],
    censor: '[REDACTED]'
  }
});

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // 1. Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:']
        }
      }
    })
  );

  // 2. CORS
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        callback(null, false);
      },
      credentials: true
    })
  );

  // 3. Correlation ID
  app.use((req, res, next) => {
    const correlationId = req.headers['x-correlation-id'] || randomUUID();
    req.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);
    next();
  });

  // 4. Structured HTTP Logging
  if (!config.isTest) {
    app.use(
      pinoHttp({
        logger,
        customProps: (req) => ({ correlationId: req.correlationId })
      })
    );
  }

  // 5. JSON Body Parser
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 6. System Health Endpoints
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: config.serviceName,
      version: config.version,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version
    });
  });

  // 7. Swagger Documentation
  app.get('/api/v1/access-control/docs/openapi.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(openApiSpec);
  });
  app.use(
    '/api/v1/access-control/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: 'Vyapaar NextGEN — Access Control Service API'
    })
  );

  // 8. Access Control Service Routes (support both /api/v1/access-control and /api/v1 for gateway flexibility)
  app.use('/api/v1/access-control', apiRoutes);
  app.use('/api/v1', apiRoutes);

  // 9. 404 Handler
  app.use((req, res, next) => {
    next(new NotFoundError(`Access control route not found: ${req.method} ${req.originalUrl}`));
  });

  // 10. Centralized Error Handler
  app.use(errorHandler);

  return app;
}
