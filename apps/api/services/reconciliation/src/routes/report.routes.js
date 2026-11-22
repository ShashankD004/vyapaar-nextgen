import { Router } from 'express';
import { reportController } from '../controllers/report.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const reportRoutes = Router();

reportRoutes.use(authenticate, organizationContext);

reportRoutes.get(
  '/summary',
  requirePermission(['reconciliation.reports.export', 'reconciliation.read']),
  reportController.getDashboardSummary
);

reportRoutes.get(
  '/unmatched-transactions',
  requirePermission(['reconciliation.reports.export', 'reconciliation.read']),
  reportController.getUnmatchedTransactions
);

reportRoutes.get(
  '/discrepancies',
  requirePermission(['reconciliation.reports.export', 'reconciliation.read']),
  reportController.getDiscrepancies
);
