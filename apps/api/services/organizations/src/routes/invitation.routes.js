import { Router } from 'express';
import { invitationController } from '../controllers/invitation.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requireRole } from '../middleware/membershipAuthorization.js';

const router = Router({ mergeParams: true });

// Organization-scoped invitation management
router.use(authenticate, organizationContext());

router.post('/', requireRole(['owner', 'admin']), invitationController.create);
router.get('/', requireRole(['owner', 'admin']), invitationController.list);
router.delete('/:invitationId', requireRole(['owner', 'admin']), invitationController.revoke);

export default router;

