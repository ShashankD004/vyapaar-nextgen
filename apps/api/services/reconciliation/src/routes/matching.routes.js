import { Router } from 'express';
import { matchingController } from '../controllers/matching.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const matchingRoutes = Router();

matchingRoutes.use(authenticate, organizationContext);

matchingRoutes.get(
  '/candidates',
  requirePermission(['reconciliation.matches.view', 'reconciliation.read']),
  matchingController.getCandidates
);

matchingRoutes.get(
  '/matches',
  requirePermission(['reconciliation.matches.view', 'reconciliation.read']),
  matchingController.listMatches
);

matchingRoutes.get(
  '/candidates/:id',
  requirePermission(['reconciliation.matches.view', 'reconciliation.read']),
  matchingController.getCandidates
);

matchingRoutes.get(
  '/transactions/:id/candidates',
  requirePermission(['reconciliation.matches.view', 'reconciliation.read']),
  matchingController.getCandidates
);

matchingRoutes.post(
  '/manual',
  requirePermission(['reconciliation.matches.create', 'reconciliation.create']),
  matchingController.createMatch
);

matchingRoutes.post(
  '/',
  requirePermission(['reconciliation.matches.create', 'reconciliation.create']),
  matchingController.createMatch
);

matchingRoutes.post(
  '/auto',
  requirePermission(['reconciliation.matches.create', 'reconciliation.create']),
  matchingController.runAutoMatching
);

matchingRoutes.post(
  '/:id/approve',
  requirePermission(['reconciliation.matches.approve', 'reconciliation.approve']),
  matchingController.approveMatch
);

matchingRoutes.post(
  '/:id/reverse',
  requirePermission('reconciliation.matches.reverse'),
  matchingController.reverseMatch
);
