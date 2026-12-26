import { Router } from 'express';
import { exportController } from '../controllers/export.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requireAnyPermission } from '../middleware/authorization.js';

const READ_PERMS = [
  'exports.read',
  'customers.read',
  'products.read',
  'invoices.read',
  'payments.read',
  'credit_notes.read',
  'audit.read',
  'reports.read'
];

const CREATE_PERMS = [
  'exports.create',
  'customers.export',
  'products.export',
  'invoices.export',
  'payments.export',
  'credit_notes.export',
  'audit.export',
  'reports.export'
];

export const exportRouter = Router();

exportRouter.use(authenticate, organizationContext);

exportRouter.get('/templates', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.templates(req, res, next));
exportRouter.get('/formats', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.formats(req, res, next));
exportRouter.get('/stats', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.stats(req, res, next));

exportRouter.post('/', requireAnyPermission(CREATE_PERMS), (req, res, next) => exportController.create(req, res, next));
exportRouter.get('/', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.list(req, res, next));
exportRouter.get('/:id', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.getById(req, res, next));
exportRouter.get('/:id/summary', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.summary(req, res, next));
exportRouter.post('/:id/cancel', requireAnyPermission(CREATE_PERMS), (req, res, next) => exportController.cancel(req, res, next));
exportRouter.get('/:id/download', requireAnyPermission(READ_PERMS), (req, res, next) => exportController.download(req, res, next));
