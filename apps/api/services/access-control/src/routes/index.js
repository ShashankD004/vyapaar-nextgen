import { Router } from 'express';
import roleRoutes from './role.routes.js';
import assignmentRoutes from './assignment.routes.js';
import permissionRoutes from './permission.routes.js';
import { assignmentController } from '../controllers/assignment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { authorizationEngine } from '../services/authorization.engine.js';
import { sendSuccess } from '../utils/response.js';
import { Role, UserRoleAssignment, sequelize } from '../models/index.js';

const router = Router();

// Internal idempotent owner role provisioning for newly created organizations
router.post('/internal/provision-owner', async (req, res, next) => {
  try {
    const { organizationId, userId } = req.body || {};
    if (!organizationId || !userId) {
      return res.status(400).json({ success: false, error: { code: 'BAD_REQUEST', message: 'organizationId and userId are required' } });
    }
    if (process.env.NODE_ENV !== 'test') {
      const [rows] = await sequelize.query(
        `SELECT id FROM organization_members
         WHERE organization_id = :organizationId AND user_id = :userId
           AND membership_role = 'owner' AND membership_status = 'active'
         LIMIT 1`,
        { replacements: { organizationId, userId } }
      );
      if (!rows || rows.length === 0) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'User is not an active owner of this organization' } });
      }
    }
    const ownerRole = await Role.findOne({ where: { role_key: 'business_owner', is_system: true } });
    if (!ownerRole) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'System owner role not found' } });
    }
    await UserRoleAssignment.findOrCreate({
      where: { organization_id: organizationId, user_id: userId, role_id: ownerRole.id },
      defaults: { organization_id: organizationId, user_id: userId, role_id: ownerRole.id, assigned_by: userId, status: 'active' }
    });
    return sendSuccess(res, { provisioned: true, organizationId, userId, role: 'owner' }, 200);
  } catch (err) {
    next(err);
  }
});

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
