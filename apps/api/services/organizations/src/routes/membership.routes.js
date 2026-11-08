import { Router } from 'express';
import { membershipController } from '../controllers/membership.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requireRole } from '../middleware/membershipAuthorization.js';

const router = Router({ mergeParams: true });

// All routes require authentication and valid active organization membership context
router.use(authenticate, organizationContext());

router.get('/', membershipController.list);
router.get('/me', membershipController.getMe);
router.patch('/:memberId/role', requireRole(['owner', 'admin']), membershipController.updateRole);
router.patch('/:memberId/status', requireRole(['owner', 'admin']), membershipController.updateStatus);
router.delete('/:memberId', requireRole(['owner', 'admin']), membershipController.remove);

export default router;

