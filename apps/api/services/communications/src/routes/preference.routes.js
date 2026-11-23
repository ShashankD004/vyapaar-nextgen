import { Router } from 'express';
import { PreferenceController } from '../controllers/preference.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission, requireAnyPermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);
router.use(organizationContext);

router.get('/preferences/:customerId', requireAnyPermission(['communications.preferences.read', 'communications.read']), PreferenceController.getCustomerPreferences);
router.post('/preferences/:customerId/consent', requirePermission('communications.preferences.manage'), PreferenceController.recordConsent);
router.post('/preferences/:customerId/revoke-consent', requirePermission('communications.preferences.manage'), PreferenceController.revokeConsent);
router.post('/preferences/:customerId/opt-out', requirePermission('communications.preferences.manage'), PreferenceController.optOut);

export default router;
