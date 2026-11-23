import { Router } from 'express';
import { CaseController } from '../controllers/case.controller.js';
import { ActivityController } from '../controllers/activity.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import {
  validate,
  createCaseSchema,
  assignCollectorSchema,
  updateStatusSchema,
  updatePrioritySchema,
  closeCaseSchema,
  createActivitySchema
} from '../validators/collections.validator.js';

export const caseRoutes = Router();

caseRoutes.use(authenticate, organizationContext);

caseRoutes.get('/', requirePermission('collections.read'), CaseController.listCases);
caseRoutes.post('/', requirePermission('collections.cases.create'), validate(createCaseSchema), CaseController.createCase);
caseRoutes.get('/:id', requirePermission('collections.read'), CaseController.getCaseById);
caseRoutes.patch('/:id/assign', requirePermission('collections.cases.assign'), validate(assignCollectorSchema), CaseController.assignCollector);
caseRoutes.patch('/:id/status', requirePermission('collections.cases.update'), validate(updateStatusSchema), CaseController.updateStatus);
caseRoutes.patch('/:id/priority', requirePermission('collections.cases.update'), validate(updatePrioritySchema), CaseController.updatePriority);
caseRoutes.post('/:id/close', requirePermission('collections.cases.close'), validate(closeCaseSchema), CaseController.closeCase);

// Case Activities sub-resource
caseRoutes.get('/:id/activities', requirePermission('collections.read'), ActivityController.listActivities);
caseRoutes.post('/:id/activities', requirePermission('collections.cases.update'), validate(createActivitySchema), ActivityController.logActivity);
