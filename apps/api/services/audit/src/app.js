import express from 'express';
import { rootRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  // Correlation ID middleware
  app.use((req, res, next) => {
    req.correlationId = req.headers['x-correlation-id'] || `trace-audit-${Date.now()}`;
    res.setHeader('X-Correlation-Id', req.correlationId);
    next();
  });

  // Mount API routes
  app.use('/', rootRouter);

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
