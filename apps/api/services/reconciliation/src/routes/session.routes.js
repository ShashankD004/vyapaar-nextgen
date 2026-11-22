import { Router } from 'express';
import { sessionController } from '../controllers/session.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const sessionRoutes = Router();

sessionRoutes.use(authenticate, organizationContext);

sessionRoutes.post(
  '/',
  requirePermission(['reconciliation.create', 'reconciliation.sessions.complete']),
  sessionController.create
);

sessionRoutes.get(
  '/',
  requirePermission(['reconciliation.sessions.complete', 'reconciliation.sessions.approve', 'reconciliation.read']),
  sessionController.list
);

sessionRoutes.get(
  '/:id',
  requirePermission(['reconciliation.sessions.complete', 'reconciliation.sessions.approve', 'reconciliation.read']),
  sessionController.getById
);

sessionRoutes.post(
  '/:id/complete',
  requirePermission(['reconciliation.sessions.complete', 'reconciliation.create']),
  sessionController.complete
);

sessionRoutes.post(
  '/:id/approve',
  requirePermission(['reconciliation.sessions.approve', 'reconciliation.approve']),
  sessionController.approve
);
