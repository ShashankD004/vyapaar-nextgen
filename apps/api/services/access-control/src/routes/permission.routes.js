import { Router } from 'express';
import { permissionController } from '../controllers/permission.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate, organizationContext);

// List all 30 granular system permissions
router.get('/', requirePermission('roles.read'), permissionController.list);

export default router;
