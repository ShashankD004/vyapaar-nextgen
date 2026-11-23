import { Router } from 'express';
import { TemplateController } from '../controllers/template.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission, requireAnyPermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);
router.use(organizationContext);

router.post('/templates', requirePermission('communications.templates.manage'), TemplateController.createTemplate);
router.get('/templates', requireAnyPermission(['communications.templates.read', 'communications.read']), TemplateController.listTemplates);
router.get('/templates/:id', requireAnyPermission(['communications.templates.read', 'communications.read']), TemplateController.getTemplate);
router.put('/templates/:id', requirePermission('communications.templates.manage'), TemplateController.updateTemplate);
router.post('/templates/:id/preview', requireAnyPermission(['communications.templates.read', 'communications.read']), TemplateController.previewTemplate);
router.post('/templates/:id/activate', requirePermission('communications.templates.manage'), TemplateController.activateTemplate);
router.post('/templates/:id/archive', requirePermission('communications.templates.manage'), TemplateController.archiveTemplate);

export default router;
