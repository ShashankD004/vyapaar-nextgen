import { Router } from 'express';
import { MessageController } from '../controllers/message.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission, requireAnyPermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);
router.use(organizationContext);

router.post('/messages', requireAnyPermission(['communications.send', 'communications.manage']), MessageController.sendMessage);
router.get('/messages', requirePermission('communications.read'), MessageController.listMessages);
router.get('/messages/:id', requirePermission('communications.read'), MessageController.getMessage);
router.post('/messages/:id/cancel', requirePermission('communications.manage'), MessageController.cancelMessage);
router.post('/messages/:id/retry', requirePermission('communications.manage'), MessageController.retryMessage);
router.get('/messages/:id/attempts', requirePermission('communications.read'), MessageController.getMessageAttempts);

router.get('/customers/:customerId/history', requirePermission('communications.read'), MessageController.getCustomerHistory);

export default router;
