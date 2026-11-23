import { Router } from 'express';
import { DisputeController } from '../controllers/dispute.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { validate, createDisputeSchema, resolveDisputeSchema } from '../validators/collections.validator.js';

export const disputeRoutes = Router();

disputeRoutes.use(authenticate, organizationContext);

disputeRoutes.get('/', requirePermission('collections.read'), DisputeController.listDisputes);
disputeRoutes.post('/', requirePermission('collections.disputes.create'), validate(createDisputeSchema), DisputeController.createDispute);
disputeRoutes.get('/:id', requirePermission('collections.read'), DisputeController.getDisputeById);
disputeRoutes.patch('/:id/assign', requirePermission('collections.disputes.manage'), DisputeController.assignDispute);
disputeRoutes.patch('/:id/status', requirePermission('collections.disputes.manage'), DisputeController.updateStatus);
disputeRoutes.post('/:id/resolve', requirePermission('collections.disputes.manage'), validate(resolveDisputeSchema), DisputeController.resolveDispute);
