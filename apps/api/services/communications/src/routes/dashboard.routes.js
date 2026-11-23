import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);
router.use(organizationContext);

router.get('/dashboard', requirePermission('communications.read'), DashboardController.getDashboardMetrics);

export default router;
