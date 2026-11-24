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
router.put('/user/:userId', requirePermission('roles.assign'), assignmentController.replaceUserRoles);

// Direct /users/:userId/roles routes
router.get('/users/:userId/roles', requirePermission('roles.read'), assignmentController.listUserRoles);
router.put('/users/:userId/roles', requirePermission('roles.assign'), assignmentController.replaceUserRoles);

// List all organization members with their active role assignments
router.get('/members', requirePermission('roles.read'), assignmentController.listOrganizationMembers);

export default router;
