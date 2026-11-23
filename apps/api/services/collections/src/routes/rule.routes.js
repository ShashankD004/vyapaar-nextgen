import { Router } from 'express';
import { RuleController } from '../controllers/rule.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { validate, createRuleSchema } from '../validators/collections.validator.js';

export const ruleRoutes = Router();

ruleRoutes.use(authenticate, organizationContext);

ruleRoutes.get('/', requirePermission('collections.rules.manage'), RuleController.listRules);
ruleRoutes.post('/', requirePermission('collections.rules.manage'), validate(createRuleSchema), RuleController.createRule);
ruleRoutes.get('/:id', requirePermission('collections.rules.manage'), RuleController.getRuleById);
ruleRoutes.put('/:id', requirePermission('collections.rules.manage'), RuleController.updateRule);
ruleRoutes.patch('/:id/status', requirePermission('collections.rules.manage'), RuleController.toggleRuleStatus);
ruleRoutes.post('/:id/execute', requirePermission('collections.rules.manage'), RuleController.executeRule);
ruleRoutes.get('/:id/executions', requirePermission('collections.rules.manage'), RuleController.listExecutions);
