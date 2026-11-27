import { Router } from 'express';
import { sequelize } from '../config/database.js';
import { creditNoteOpenApiSpec } from '../utils/openapi-spec.js';
import { creditNoteRouter } from './credit-note.routes.js';

export const rootRouter = Router();

rootRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'credit-note-service',
    timestamp: new Date().toISOString()
  });
});

rootRouter.get('/ready', async (_req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      status: 'ready',
      service: 'credit-note-service',
      checks: { database: 'ok' }
    });
  } catch (err) {
    return res.status(503).json({
      status: 'not_ready',
      service: 'credit-note-service',
      checks: { database: err.message }
    });
  }
});

rootRouter.get('/api/v1/credit-notes/docs/openapi.json', (_req, res) => {
  res.status(200).json(creditNoteOpenApiSpec);
});

rootRouter.use('/api/v1/credit-notes', creditNoteRouter);
