import express from 'express';
import { rootRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.use((req, res, next) => {
    req.correlationId = req.headers['x-correlation-id'] || `trace-notif-${Date.now()}`;
    res.setHeader('X-Correlation-Id', req.correlationId);
    next();
  });

  app.use('/', rootRouter);

  app.use(errorHandler);

  return app;
}
