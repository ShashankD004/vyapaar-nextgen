import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/index.js';
import { requestLogger } from './middleware/request-logger.js';
import { notFoundHandler } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import { healthRouter } from './routes/health.js';

export function createApp() {
  const app = express();

  // Security headers via Helmet
  app.use(helmet());

  // CORS configuration
  app.use(
    cors({
      origin: config.corsOrigin === '*' ? '*' : [config.corsOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id'],
      credentials: true
    })
  );

  // Body parser for JSON with sensible payload size limit
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Correlation ID and request logging
  app.use(requestLogger);

  // Root welcoming route
  app.get('/', (req, res) => {
    res.json({
      name: 'Vyapaar NextGEN API Gateway',
      version: config.version,
      status: 'operational',
      documentation: '/docs',
      health: '/health'
    });
  });

  // Health endpoint
  app.use('/', healthRouter);

  // 404 handler for unmatched routes
  app.use(notFoundHandler);

  // Structured operational error handler
  app.use(errorHandler);

  return app;
}

