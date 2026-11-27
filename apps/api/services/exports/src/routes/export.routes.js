import { Router } from 'express';
import { exportController } from '../controllers/export.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';

export const exportRouter = Router();

exportRouter.use(authenticate, organizationContext);

exportRouter.get('/templates', (req, res, next) => exportController.templates(req, res, next));
exportRouter.get('/formats', (req, res, next) => exportController.formats(req, res, next));
exportRouter.get('/stats', (req, res, next) => exportController.stats(req, res, next));

exportRouter.post('/', (req, res, next) => exportController.create(req, res, next));
exportRouter.get('/', (req, res, next) => exportController.list(req, res, next));
exportRouter.get('/:id', (req, res, next) => exportController.getById(req, res, next));
exportRouter.get('/:id/summary', (req, res, next) => exportController.summary(req, res, next));
exportRouter.post('/:id/cancel', (req, res, next) => exportController.cancel(req, res, next));
exportRouter.get('/:id/download', (req, res, next) => exportController.download(req, res, next));
