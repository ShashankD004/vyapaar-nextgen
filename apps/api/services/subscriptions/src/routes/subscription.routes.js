import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import {
  getPlans,
  getPlanByCode,
  getCurrentSubscription,
  postCreateSubscription,
  getSubscriptionById,
  postUpgrade,
  postDowngrade,
  postCancel,
  postReactivate,
  postConfirmPaymentWebhook,
  getEntitlements,
  getAllUsage,
  getFeatureUsage,
  postRecordUsage,
  getBillingHistory,
  getBillingRecordById,
  getAdminPlans,
  postAdminPlan,
  patchAdminPlan,
  postAdminEntitlementOverride
} from '../controllers/subscription.controller.js';

const router = Router();

// Public plan catalogue
router.get('/plans', getPlans);
router.get('/plans/:planCode', getPlanByCode);

router.use(authenticate);

// Platform admin routes
router.get('/admin/plans', requirePermission('subscriptions.manage_plans'), getAdminPlans);
router.post('/admin/plans', requirePermission('subscriptions.manage_plans'), postAdminPlan);
router.patch('/admin/plans/:id', requirePermission('subscriptions.manage_plans'), patchAdminPlan);
router.post(
  '/admin/entitlement-overrides',
  requirePermission('subscriptions.manage_overrides'),
  postAdminEntitlementOverride
);

// Tenant-scoped subscription routes
router.use(organizationContext);

router.get('/current', requirePermission('subscriptions.read'), getCurrentSubscription);
router.post('/', requirePermission('subscriptions.manage'), postCreateSubscription);
router.get('/entitlements', requirePermission('subscriptions.read'), getEntitlements);
router.get('/usage', requirePermission('subscriptions.read'), getAllUsage);
router.get('/usage/:featureCode', requirePermission('subscriptions.read'), getFeatureUsage);
router.post('/usage/:featureCode', requirePermission('subscriptions.manage_entitlements'), postRecordUsage);
router.get('/billing-history', requirePermission('subscriptions.read'), getBillingHistory);
router.get('/billing-history/:id', requirePermission('subscriptions.read'), getBillingRecordById);

router.get('/:id', requirePermission('subscriptions.read'), getSubscriptionById);
router.post('/:id/upgrade', requirePermission('subscriptions.upgrade'), postUpgrade);
router.post('/:id/downgrade', requirePermission('subscriptions.downgrade'), postDowngrade);
router.post('/:id/cancel', requirePermission('subscriptions.cancel'), postCancel);
router.post('/:id/reactivate', requirePermission('subscriptions.manage'), postReactivate);
router.post('/:id/confirm-payment', requirePermission('subscriptions.manage_billing'), postConfirmPaymentWebhook);

export default router;
