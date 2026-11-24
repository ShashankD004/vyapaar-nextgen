import { Router } from 'express';
import roleRoutes from './role.routes.js';
import assignmentRoutes from './assignment.routes.js';
import permissionRoutes from './permission.routes.js';
import { assignmentController } from '../controllers/assignment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { authorizationEngine } from '../services/authorization.engine.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

// Sub-routers
router.use('/roles', roleRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/permissions', permissionRoutes);

// Current user's effective permissions for active organization context
router.get(
  '/me/permissions',
  authenticate,
  organizationContext,
  assignmentController.getMyPermissions
);

// Current user's comprehensive effective access breakdown
router.get(
  '/me/effective-access',
  authenticate,
  organizationContext,
  assignmentController.getEffectiveAccess
);

// Organization user role access management routes
router.get(
  '/users/:userId/roles',
  authenticate,
  organizationContext,
  assignmentController.listUserRoles
);

router.put(
  '/users/:userId/roles',
  authenticate,
  organizationContext,
  assignmentController.replaceUserRoles
);

// High-performance direct permission authorization check
router.post(
  '/authorize',
  authenticate,
  organizationContext,
  async (req, res, next) => {
    try {
      const { permission, permissions, mode = 'all' } = req.body;
      let allowed = false;

      if (permission) {
        allowed = await authorizationEngine.hasPermission(
          req.user.id,
          req.organizationId,
          permission
        );
      } else if (Array.isArray(permissions)) {
        if (mode === 'any') {
          allowed = await authorizationEngine.hasAnyPermission(
            req.user.id,
            req.organizationId,
            permissions
          );
        } else {
          allowed = await authorizationEngine.hasAllPermissions(
            req.user.id,
            req.organizationId,
            permissions
          );
        }
      }

      return sendSuccess(res, {
        allowed,
        organizationId: req.organizationId,
        userId: req.user.id
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
