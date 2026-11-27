import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '25mb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'file-storage', timestamp: new Date().toISOString() });
  });

  app.get('/ready', (_req, res) => {
    res.json({ status: 'ready', service: 'file-storage' });
  });

  app.use('/api/v1/files', routes);
  app.use('/api/v1/storage', routes);
  app.use(errorHandler);

  return app;
}
