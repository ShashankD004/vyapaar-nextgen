import { AppError } from '@vyapaar/shared';
import {
  SubscriptionPlan,
  Subscription,
  SubscriptionEntitlement,
  SubscriptionUsageRecord,
  SubscriptionBillingRecord,
  SubscriptionHistory
} from '../models/index.js';
import {
  ensureDefaultPlans,
  createSubscription,
  handlePaymentConfirmed,
  upgradeSubscription,
  downgradeSubscription,
  cancelSubscription,
  reactivateSubscription,
  checkAndGetUsage,
  recordUsageDelta
} from '../services/subscription.service.js';
import { ok } from '../utils/response.js';

export async function getPlans(_req, res, next) {
  try {
    await ensureDefaultPlans();
    const plans = await SubscriptionPlan.findAll({
      where: { isPublic: true, isActive: true },
      order: [['basePrice', 'ASC']]
    });
    return ok(res, plans);
  } catch (err) {
    return next(err);
  }
}

export async function getPlanByCode(req, res, next) {
  try {
    await ensureDefaultPlans();
    const plan = await SubscriptionPlan.findOne({ where: { planCode: req.params.planCode } });
    if (!plan) throw new AppError('Subscription plan not found', 404, 'PLAN_NOT_FOUND');
    return ok(res, plan);
  } catch (err) {
    return next(err);
  }
}

export async function getCurrentSubscription(req, res, next) {
  try {
    const sub = await Subscription.findOne({
      where: { organizationId: req.organizationId },
      order: [['createdAt', 'DESC']],
      include: [
        { model: SubscriptionEntitlement, as: 'entitlements' },
        { model: SubscriptionBillingRecord, as: 'billingRecords' },
        { model: SubscriptionHistory, as: 'history' }
      ]
    });
    return ok(res, sub);
  } catch (err) {
    return next(err);
  }
}

export async function postCreateSubscription(req, res, next) {
  try {
    const sub = await createSubscription({
      organizationId: req.organizationId,
      planCode: req.body.planCode,
      startTrial: Boolean(req.body.startTrial),
      discountAmount: req.body.discountAmount || '0.00',
      actorUserId: req.user.id
    });
    return ok(res, sub, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getSubscriptionById(req, res, next) {
  try {
    const sub = await Subscription.findOne({
      where: { id: req.params.id, organizationId: req.organizationId },
      include: [
        { model: SubscriptionEntitlement, as: 'entitlements' },
        { model: SubscriptionBillingRecord, as: 'billingRecords' },
        { model: SubscriptionHistory, as: 'history' }
      ]
    });
    if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
    return ok(res, sub);
  } catch (err) {
    return next(err);
  }
}

export async function postUpgrade(req, res, next) {
  try {
    const sub = await upgradeSubscription({
      organizationId: req.organizationId,
      subscriptionId: req.params.id,
      newPlanCode: req.body.planCode,
      actorUserId: req.user.id
    });
    return ok(res, sub);
  } catch (err) {
    return next(err);
  }
}

export async function postDowngrade(req, res, next) {
  try {
    const sub = await downgradeSubscription({
      organizationId: req.organizationId,
      subscriptionId: req.params.id,
      newPlanCode: req.body.planCode,
      actorUserId: req.user.id
    });
    return ok(res, sub);
  } catch (err) {
    return next(err);
  }
}

export async function postCancel(req, res, next) {
  try {
    const sub = await cancelSubscription({
      organizationId: req.organizationId,
      subscriptionId: req.params.id,
      immediate: Boolean(req.body?.immediate),
      actorUserId: req.user.id
    });
    return ok(res, sub);
  } catch (err) {
    return next(err);
  }
}

export async function postReactivate(req, res, next) {
  try {
    const sub = await reactivateSubscription({
      organizationId: req.organizationId,
      subscriptionId: req.params.id,
      actorUserId: req.user.id
    });
    return ok(res, sub);
  } catch (err) {
    return next(err);
  }
}

export async function postConfirmPaymentWebhook(req, res, next) {
  try {
    const result = await handlePaymentConfirmed({
      organizationId: req.organizationId,
      subscriptionId: req.params.id,
      billingRecordId: req.body.billingRecordId,
      paymentEventId: req.body.paymentEventId,
      paymentReference: req.body.paymentReference
    });
    return ok(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function getEntitlements(req, res, next) {
  try {
    const rows = await SubscriptionEntitlement.findAll({ where: { organizationId: req.organizationId } });
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
}

export async function getAllUsage(req, res, next) {
  try {
    const rows = await SubscriptionUsageRecord.findAll({ where: { organizationId: req.organizationId } });
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
}

export async function getFeatureUsage(req, res, next) {
  try {
    const result = await checkAndGetUsage(req.organizationId, req.params.featureCode);
    return ok(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function postRecordUsage(req, res, next) {
  try {
    const result = await recordUsageDelta({
      organizationId: req.organizationId,
      featureCode: req.params.featureCode,
      delta: Number(req.body.delta || 0),
      eventId: req.body.eventId
    });
    return ok(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function getBillingHistory(req, res, next) {
  try {
    const rows = await SubscriptionBillingRecord.findAll({
      where: { organizationId: req.organizationId },
      order: [['createdAt', 'DESC']]
    });
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
}

export async function getBillingRecordById(req, res, next) {
  try {
    const row = await SubscriptionBillingRecord.findOne({
      where: { id: req.params.id, organizationId: req.organizationId }
    });
    if (!row) throw new AppError('Billing record not found', 404, 'BILLING_RECORD_NOT_FOUND');
    return ok(res, row);
  } catch (err) {
    return next(err);
  }
}

export async function getAdminPlans(_req, res, next) {
  try {
    await ensureDefaultPlans();
    const plans = await SubscriptionPlan.findAll({ order: [['basePrice', 'ASC']] });
    return ok(res, plans);
  } catch (err) {
    return next(err);
  }
}

export async function postAdminPlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.create(req.body);
    return ok(res, plan, 201);
  } catch (err) {
    return next(err);
  }
}

export async function patchAdminPlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.findByPk(req.params.id);
    if (!plan) throw new AppError('Plan not found', 404, 'PLAN_NOT_FOUND');
    await plan.update({ ...req.body, version: Number(plan.version) + 1 });
    return ok(res, plan);
  } catch (err) {
    return next(err);
  }
}

export async function postAdminEntitlementOverride(req, res, next) {
  try {
    const { organizationId, featureCode, enabled, limitValue } = req.body;
    const sub = await Subscription.findOne({ where: { organizationId }, order: [['createdAt', 'DESC']] });
    if (!sub) throw new AppError('Organization has no subscription', 404, 'SUBSCRIPTION_NOT_FOUND');

    const [ent, created] = await SubscriptionEntitlement.findOrCreate({
      where: { organizationId, featureCode },
      defaults: {
        organizationId,
        subscriptionId: sub.id,
        featureCode,
        enabled: Boolean(enabled),
        limitValue: limitValue ?? null,
        isOverride: true
      }
    });
    if (!created) {
      await ent.update({ enabled: Boolean(enabled), limitValue: limitValue ?? ent.limitValue, isOverride: true });
    }
    return ok(res, ent);
  } catch (err) {
    return next(err);
  }
}
