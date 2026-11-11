import { Router } from 'express';
import { assignmentController } from '../controllers/assignment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate, organizationContext);

// Assign a role to a user in the current organization
router.post('/', requirePermission('roles.assign'), assignmentController.assign);

// Revoke a role assignment
router.delete('/:assignmentId', requirePermission('roles.assign'), assignmentController.revoke);

// List role assignments for a specific user in the current organization
router.get('/user/:userId', requirePermission('roles.read'), assignmentController.listUserRoles);

export default router;
