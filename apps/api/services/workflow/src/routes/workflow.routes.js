import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import {
  getDefinitions,
  getDefinition,
  postDefinition,
  postStartInstance,
  getInstances,
  getInstanceById,
  postCancelInstance,
  getMyTasks,
  getAllTasks,
  postApproveTask,
  postRejectTask,
  postRequestChangesTask,
  postReassignTask,
  getSummary,
  getOverdue,
  postProcessEscalations,
  getFailed
} from '../controllers/workflow.controller.js';

const router = Router();

router.use(authenticate, organizationContext);

router.get('/summary', requirePermission('workflows.read'), getSummary);
router.get('/overdue', requirePermission('workflows.read'), getOverdue);
router.post('/escalate-overdue', requirePermission('workflows.manage'), postProcessEscalations);
router.get('/failed', requirePermission('workflows.read'), getFailed);

router.get('/definitions', requirePermission('workflows.read'), getDefinitions);
router.post('/definitions', requirePermission('workflows.manage'), postDefinition);
router.get('/definitions/:id', requirePermission('workflows.read'), getDefinition);

router.get('/instances', requirePermission('workflows.read'), getInstances);
router.post('/instances', requirePermission('workflows.start'), postStartInstance);
router.get('/instances/:id', requirePermission('workflows.read'), getInstanceById);
router.post('/instances/:id/cancel', requirePermission('workflows.cancel'), postCancelInstance);

router.get('/tasks', requirePermission('workflows.read'), getAllTasks);
router.get('/tasks/my', requirePermission('workflows.read'), getMyTasks);
router.post('/tasks/:id/approve', requirePermission('workflows.approve'), postApproveTask);
router.post('/tasks/:id/reject', requirePermission('workflows.approve'), postRejectTask);
router.post('/tasks/:id/request-changes', requirePermission('workflows.approve'), postRequestChangesTask);
router.post('/tasks/:id/reassign', requirePermission('workflows.reassign'), postReassignTask);

export default router;
