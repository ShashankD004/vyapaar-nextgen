import express from 'express';
import { mainRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(express.json());

  // Correlation ID middleware
  app.use((req, res, next) => {
    req.correlationId = req.headers['x-correlation-id'] || `trace-int-${Date.now()}`;
    res.setHeader('X-Correlation-Id', req.correlationId);
    next();
  });

  // Mount API routes
  app.use('/api/v1/intelligence', mainRouter);
  app.use('/', mainRouter);

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
