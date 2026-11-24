import { Router } from 'express';
import { roleController } from '../controllers/role.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate, organizationContext);

router.get('/', requirePermission('roles.read'), roleController.list);
router.get('/:roleId', requirePermission('roles.read'), roleController.getById);
router.post('/', requirePermission('roles.create'), roleController.create);
router.patch('/:roleId', requirePermission('roles.update'), roleController.update);
router.put('/:roleId/permissions', requirePermission('roles.update'), roleController.replacePermissions);
router.post('/:roleId/permissions', requirePermission('roles.update'), roleController.replacePermissions);
router.delete('/:roleId', requirePermission('roles.delete'), roleController.archive);

export default router;
