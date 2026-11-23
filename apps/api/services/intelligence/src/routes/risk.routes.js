import { Router } from 'express';
import { RiskController } from '../controllers/risk.controller.js';
import { requirePermission } from '../middleware/authorization.js';
import { validateBody, assessInvoiceRiskSchema } from '../validators/intelligence.validator.js';

export const riskRoutes = Router();

riskRoutes.post('/', requirePermission('intelligence.read'), validateBody(assessInvoiceRiskSchema), RiskController.assessInvoice);
riskRoutes.get('/', requirePermission('intelligence.read'), RiskController.listAssessments);
riskRoutes.get('/:id', requirePermission('intelligence.read'), RiskController.getAssessment);
