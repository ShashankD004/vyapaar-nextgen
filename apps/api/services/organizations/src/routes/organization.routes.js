import { Router } from 'express';
import { organizationController } from '../controllers/organization.controller.js';
import { invitationController } from '../controllers/invitation.controller.js';
import membershipRoutes from './membership.routes.js';
import invitationRoutes from './invitation.routes.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requireRole } from '../middleware/membershipAuthorization.js';

const router = Router();

// 1. Unscoped organization endpoints (authenticated user context)
router.post('/', authenticate, organizationController.create);
router.get('/', authenticate, organizationController.listMine);

// Allow accepting invitation under organizations router as well
router.post('/invitations/accept', authenticate, invitationController.accept);

// 2. Nested routers for members and invitations
router.use('/:organizationId/members', membershipRoutes);
router.use('/:organizationId/invitations', invitationRoutes);

// 3. Organization-scoped endpoints
router.get('/:id', authenticate, organizationContext(), organizationController.getById);
router.patch('/:id', authenticate, organizationContext(), requireRole(['owner', 'admin']), organizationController.update);

router.post(
  '/:id/suspend',
  authenticate,
  organizationContext(),
  requireRole(['owner']),
  organizationController.suspend
);

router.post(
  '/:id/reactivate',
  authenticate,
  organizationContext({ allowSuspended: true }),
  requireRole(['owner']),
  organizationController.reactivate
);

router.get('/:id/settings', authenticate, organizationContext(), organizationController.getSettings);
router.patch(
  '/:id/settings',
  authenticate,
  organizationContext(),
  requireRole(['owner', 'admin']),
  organizationController.updateSettings
);

export default router;

