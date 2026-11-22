import { Router } from 'express';
import { bankAccountRoutes } from './bank-account.routes.js';
import { statementRoutes } from './statement.routes.js';
import { matchingRoutes } from './matching.routes.js';
import { sessionRoutes } from './session.routes.js';
import { exceptionRoutes } from './exception.routes.js';
import { reportRoutes } from './report.routes.js';
import { reportController } from '../controllers/report.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const apiRouter = Router();

// Subdomain routes
apiRouter.use('/bank-accounts', bankAccountRoutes);
apiRouter.use('/statements', statementRoutes);
apiRouter.use('/matches', matchingRoutes);
apiRouter.use('/matching', matchingRoutes);
apiRouter.use('/sessions', sessionRoutes);
apiRouter.use('/exceptions', exceptionRoutes);
apiRouter.use('/reports', reportRoutes);

// Dashboard stats endpoint alias directly on root
apiRouter.get(
  '/stats',
  authenticate,
  organizationContext,
  requirePermission('reconciliation.read'),
  reportController.getDashboardSummary
);
apiRouter.get(
  '/summary',
  authenticate,
  organizationContext,
  requirePermission('reconciliation.read'),
  reportController.getDashboardSummary
);
