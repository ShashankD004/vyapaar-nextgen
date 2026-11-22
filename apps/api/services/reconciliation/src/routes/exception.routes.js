import { Router } from 'express';
import { exceptionController } from '../controllers/exception.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const exceptionRoutes = Router();

exceptionRoutes.use(authenticate, organizationContext);

exceptionRoutes.get(
  '/',
  requirePermission(['reconciliation.exceptions.manage', 'reconciliation.read']),
  exceptionController.list
);

exceptionRoutes.get(
  '/:id',
  requirePermission(['reconciliation.exceptions.manage', 'reconciliation.read']),
  exceptionController.getById
);

exceptionRoutes.post(
  '/',
  requirePermission(['reconciliation.exceptions.manage', 'reconciliation.create']),
  exceptionController.create
);

exceptionRoutes.patch(
  '/:id/assign',
  requirePermission('reconciliation.exceptions.manage'),
  exceptionController.assign
);

exceptionRoutes.put(
  '/:id/assign',
  requirePermission('reconciliation.exceptions.manage'),
  exceptionController.assign
);

exceptionRoutes.post(
  '/:id/resolve',
  requirePermission('reconciliation.exceptions.manage'),
  exceptionController.resolve
);
