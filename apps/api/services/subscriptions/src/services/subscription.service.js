import { randomUUID } from 'crypto';
import { Op } from 'sequelize';
import { AppError } from '@vyapaar/shared';
import {
  sequelize,
  SubscriptionPlan,
  Subscription,
  SubscriptionEntitlement,
  SubscriptionUsageRecord,
  SubscriptionBillingRecord,
  SubscriptionHistory,
  ProcessedEvent
} from '../models/index.js';
import { DEFAULT_PLANS } from '../constants/default-plans.js';
import { calculateBillingTotals, calculateProrationDifference } from '../billing/money.js';
import { SUBSCRIPTION_EVENTS } from '../events/subscription.events.js';
import { recordOutboxEvent } from '../events/subscription.publisher.js';

export async function ensureDefaultPlans() {
  for (const plan of DEFAULT_PLANS) {
    const existing = await SubscriptionPlan.findOne({ where: { planCode: plan.planCode } });
    if (!existing) {
      await SubscriptionPlan.create(plan);
    }
  }
}

function addInterval(date, interval, count = 1) {
  const d = new Date(date);
  if (interval === 'annually') d.setUTCFullYear(d.getUTCFullYear() + count);
  else if (interval === 'quarterly') d.setUTCMonth(d.getUTCMonth() + 3 * count);
  else if (interval === 'half_yearly') d.setUTCMonth(d.getUTCMonth() + 6 * count);
  else d.setUTCMonth(d.getUTCMonth() + count);
  return d;
}

async function syncEntitlementsFromPlan(organizationId, subscription, plan, transaction) {
  const features = plan.features || {};
  for (const [featureCode, cfg] of Object.entries(features)) {
    const existing = await SubscriptionEntitlement.findOne({
      where: { organizationId, featureCode },
      transaction
    });
    if (existing && existing.isOverride) {
      // Preserve authorized admin overrides unless explicitly cleared
      await existing.update({ subscriptionId: subscription.id }, { transaction });
      continue;
    }
    if (existing) {
      await existing.update(
        {
          subscriptionId: subscription.id,
          enabled: Boolean(cfg.enabled),
          limitValue: cfg.limitValue ?? null,
          unit: cfg.unit || null,
          sourcePlanVersion: plan.version,
          effectiveFrom: new Date()
        },
        { transaction }
      );
    } else {
      await SubscriptionEntitlement.create(
        {
          organizationId,
          subscriptionId: subscription.id,
          featureCode,
          enabled: Boolean(cfg.enabled),
          limitValue: cfg.limitValue ?? null,
          unit: cfg.unit || null,
          sourcePlanVersion: plan.version,
          isOverride: false
        },
        { transaction }
      );
    }
  }
}

export async function createSubscription({ organizationId, planCode, startTrial = false, discountAmount = '0.00', actorUserId }) {
  await ensureDefaultPlans();
  const plan = await SubscriptionPlan.findOne({ where: { planCode, isActive: true } });
  if (!plan) throw new AppError(`Active plan not found: ${planCode}`, 404, 'PLAN_NOT_FOUND');

  // Prevent repeated trial abuse if org already had a trial
  if (startTrial) {
    if (Number(plan.trialDays) <= 0) {
      throw new AppError(`Plan ${planCode} does not offer a trial`, 400, 'TRIAL_NOT_ELIGIBLE');
    }
    const priorTrial = await Subscription.findOne({
      where: { organizationId, trialStartAt: { [Op.ne]: null } }
    });
    if (priorTrial) {
      throw new AppError('Organization has already consumed its trial allowance', 409, 'TRIAL_ALREADY_USED');
    }
  }

  const now = new Date();
  const periodEnd = addInterval(now, plan.billingInterval, plan.billingIntervalCount);
  const totals = calculateBillingTotals({
    basePrice: plan.basePrice,
    discountAmount,
    taxRatePercent: plan.taxRatePercent
  });

  return sequelize.transaction(async (transaction) => {
    const status = startTrial ? 'TRIALING' : 'PENDING_ACTIVATION';
    const trialEndAt = startTrial ? new Date(now.getTime() + plan.trialDays * 86400 * 1000) : null;

    const sub = await Subscription.create(
      {
        organizationId,
        planId: plan.id,
        planCode: plan.planCode,
        status,
        billingInterval: plan.billingInterval,
        currency: plan.currency,
        basePriceSnapshot: totals.baseAmount,
        discountAmount: totals.discountAmount,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        trialStartAt: startTrial ? now : null,
        trialEndAt,
        currentPeriodStart: now,
        currentPeriodEnd: startTrial ? trialEndAt : periodEnd,
        nextBillingAt: startTrial ? trialEndAt : periodEnd,
        paymentStatus: startTrial ? 'TRIAL' : 'PENDING'
      },
      { transaction }
    );

    if (startTrial) {
      await syncEntitlementsFromPlan(organizationId, sub, plan, transaction);
    } else {
      // Paid plan requires authoritative payment confirmation before granting paid entitlements
      await SubscriptionBillingRecord.create(
        {
          organizationId,
          subscriptionId: sub.id,
          billingReference: `SUB-INV-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
          planCode: plan.planCode,
          periodStart: now,
          periodEnd,
          currency: plan.currency,
          baseAmount: totals.baseAmount,
          discountAmount: totals.discountAmount,
          taxAmount: totals.taxAmount,
          totalAmount: totals.totalAmount,
          paymentStatus: 'PENDING'
        },
        { transaction }
      );
    }

    await SubscriptionHistory.create(
      {
        organizationId,
        subscriptionId: sub.id,
        eventType: startTrial ? 'TRIAL_STARTED' : 'SUBSCRIPTION_CREATED',
        actorUserId,
        summary: `Subscription ${status} on plan ${plan.name} (${totals.totalAmount} ${plan.currency})`,
        details: { planCode: plan.planCode, totals }
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: sub.id,
      eventType: startTrial ? SUBSCRIPTION_EVENTS.TRIAL_STARTED : SUBSCRIPTION_EVENTS.CREATED,
      data: { subscriptionId: sub.id, planCode: plan.planCode, status, totalAmount: totals.totalAmount },
      transaction
    });

    return sub;
  });
}

export async function handlePaymentConfirmed({
  organizationId,
  subscriptionId,
  billingRecordId,
  paymentEventId,
  paymentReference
}) {
  if (!paymentEventId) {
    throw new AppError('paymentEventId is required for idempotent confirmation', 400, 'MISSING_EVENT_ID');
  }

  const already = await ProcessedEvent.findByPk(paymentEventId);
  if (already) {
    const current = await Subscription.findOne({ where: { id: subscriptionId, organizationId } });
    return { subscription: current, duplicate: true };
  }

  return sequelize.transaction(async (transaction) => {
    const sub = await Subscription.findOne({ where: { id: subscriptionId, organizationId }, transaction });
    if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');

    const plan = await SubscriptionPlan.findByPk(sub.planId, { transaction });
    const billing = billingRecordId
      ? await SubscriptionBillingRecord.findOne({ where: { id: billingRecordId, organizationId }, transaction })
      : await SubscriptionBillingRecord.findOne({
          where: { subscriptionId: sub.id, paymentStatus: 'PENDING' },
          order: [['createdAt', 'DESC']],
          transaction
        });

    const isRenewal = sub.status === 'ACTIVE' || sub.status === 'PAST_DUE';
    const nextStart = isRenewal && sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : new Date();
    const nextEnd = addInterval(nextStart, plan.billingInterval, plan.billingIntervalCount);

    await sub.update(
      {
        status: 'ACTIVE',
        paymentStatus: 'PAID',
        currentPeriodStart: nextStart,
        currentPeriodEnd: nextEnd,
        nextBillingAt: nextEnd
      },
      { transaction }
    );

    if (billing) {
      await billing.update(
        { paymentStatus: 'PAID', paymentReference: paymentReference || 'CONFIRMED', paymentEventId },
        { transaction }
      );
    }

    await syncEntitlementsFromPlan(organizationId, sub, plan, transaction);
    await ProcessedEvent.create({ eventId: paymentEventId, eventType: 'subscription_payment.confirmed.v1' }, { transaction });

    await SubscriptionHistory.create(
      {
        organizationId,
        subscriptionId: sub.id,
        eventType: isRenewal ? 'RENEWED' : 'ACTIVATED',
        summary: `Payment confirmed (${paymentReference || paymentEventId}); period active until ${nextEnd.toISOString()}`,
        details: { paymentEventId, paymentReference }
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: sub.id,
      eventType: isRenewal ? SUBSCRIPTION_EVENTS.RENEWED : SUBSCRIPTION_EVENTS.ACTIVATED,
      data: { subscriptionId: sub.id, planCode: sub.planCode, currentPeriodEnd: nextEnd },
      transaction
    });

    return { subscription: sub, duplicate: false };
  });
}

export async function handlePaymentFailed({ organizationId, subscriptionId, paymentEventId, reason }) {
  return sequelize.transaction(async (transaction) => {
    const sub = await Subscription.findOne({ where: { id: subscriptionId, organizationId }, transaction });
    if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');

    await sub.update({ status: 'PAST_DUE', paymentStatus: 'FAILED' }, { transaction });
    await SubscriptionHistory.create(
      {
        organizationId,
        subscriptionId: sub.id,
        eventType: 'PAYMENT_FAILED',
        summary: `Subscription moved to PAST_DUE: ${reason || 'Payment failed'}`,
        details: { paymentEventId, reason }
      },
      { transaction }
    );
    await recordOutboxEvent({
      organizationId,
      aggregateId: sub.id,
      eventType: SUBSCRIPTION_EVENTS.PAYMENT_FAILED,
      data: { subscriptionId: sub.id, reason },
      transaction
    });
    return sub;
  });
}

export async function upgradeSubscription({ organizationId, subscriptionId, newPlanCode, actorUserId }) {
  await ensureDefaultPlans();
  const sub = await Subscription.findOne({ where: { id: subscriptionId, organizationId } });
  if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');
  if (!['ACTIVE', 'TRIALING'].includes(sub.status)) {
    throw new AppError(`Cannot upgrade subscription in status ${sub.status}`, 409, 'INVALID_SUBSCRIPTION_STATE');
  }

  const newPlan = await SubscriptionPlan.findOne({ where: { planCode: newPlanCode, isActive: true } });
  if (!newPlan) throw new AppError(`Plan not found: ${newPlanCode}`, 404, 'PLAN_NOT_FOUND');

  const prorationBase = calculateProrationDifference({
    currentBasePrice: sub.basePriceSnapshot,
    newBasePrice: newPlan.basePrice,
    remainingDays: 15,
    totalDays: 30
  });
  const totals = calculateBillingTotals({
    basePrice: prorationBase,
    taxRatePercent: newPlan.taxRatePercent
  });

  return sequelize.transaction(async (transaction) => {
    await sub.update(
      {
        planId: newPlan.id,
        planCode: newPlan.planCode,
        basePriceSnapshot: newPlan.basePrice,
        scheduledDowngradePlanCode: null
      },
      { transaction }
    );
    await syncEntitlementsFromPlan(organizationId, sub, newPlan, transaction);

    await SubscriptionBillingRecord.create(
      {
        organizationId,
        subscriptionId: sub.id,
        billingReference: `SUB-UPG-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`,
        planCode: newPlan.planCode,
        periodStart: new Date(),
        periodEnd: sub.currentPeriodEnd || addInterval(new Date(), newPlan.billingInterval),
        currency: newPlan.currency,
        baseAmount: totals.baseAmount,
        discountAmount: '0.00',
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        paymentStatus: 'PAID'
      },
      { transaction }
    );

    await SubscriptionHistory.create(
      {
        organizationId,
        subscriptionId: sub.id,
        eventType: 'UPGRADED',
        actorUserId,
        summary: `Upgraded to ${newPlan.name} (prorated charge ${totals.totalAmount} ${newPlan.currency})`,
        details: { newPlanCode, prorationBase, totals }
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: sub.id,
      eventType: SUBSCRIPTION_EVENTS.UPGRADED,
      data: { subscriptionId: sub.id, newPlanCode },
      transaction
    });

    return sub;
  });
}

export async function downgradeSubscription({ organizationId, subscriptionId, newPlanCode, actorUserId }) {
  await ensureDefaultPlans();
  const sub = await Subscription.findOne({ where: { id: subscriptionId, organizationId } });
  if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');

  const newPlan = await SubscriptionPlan.findOne({ where: { planCode: newPlanCode, isActive: true } });
  if (!newPlan) throw new AppError(`Plan not found: ${newPlanCode}`, 404, 'PLAN_NOT_FOUND');

  // End-of-cycle downgrade policy preserves existing business records and current period entitlements
  await sub.update({ scheduledDowngradePlanCode: newPlanCode });
  await SubscriptionHistory.create({
    organizationId,
    subscriptionId: sub.id,
    eventType: 'DOWNGRADE_SCHEDULED',
    actorUserId,
    summary: `Scheduled downgrade to ${newPlan.name} effective at period end (zero data deleted)`,
    details: { newPlanCode, effectiveAt: sub.currentPeriodEnd }
  });
  await recordOutboxEvent({
    organizationId,
    aggregateId: sub.id,
    eventType: SUBSCRIPTION_EVENTS.DOWNGRADED,
    data: { subscriptionId: sub.id, newPlanCode, effectiveAt: sub.currentPeriodEnd }
  });
  return sub;
}

export async function cancelSubscription({ organizationId, subscriptionId, immediate = false, actorUserId }) {
  const sub = await Subscription.findOne({ where: { id: subscriptionId, organizationId } });
  if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');

  return sequelize.transaction(async (transaction) => {
    if (immediate) {
      await sub.update({ status: 'CANCELLED', cancelledAt: new Date(), endedAt: new Date() }, { transaction });
      await SubscriptionEntitlement.update(
        { enabled: false, effectiveUntil: new Date() },
        { where: { organizationId, subscriptionId: sub.id }, transaction }
      );
    } else {
      await sub.update({ cancelAtPeriodEnd: true, cancelledAt: new Date() }, { transaction });
    }

    await SubscriptionHistory.create(
      {
        organizationId,
        subscriptionId: sub.id,
        eventType: 'CANCELLED',
        actorUserId,
        summary: immediate ? 'Subscription cancelled immediately' : 'Subscription scheduled for cancellation at period end'
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: sub.id,
      eventType: SUBSCRIPTION_EVENTS.CANCELLED,
      data: { subscriptionId: sub.id, immediate },
      transaction
    });

    return sub;
  });
}

export async function reactivateSubscription({ organizationId, subscriptionId, actorUserId }) {
  const sub = await Subscription.findOne({ where: { id: subscriptionId, organizationId } });
  if (!sub) throw new AppError('Subscription not found', 404, 'SUBSCRIPTION_NOT_FOUND');

  if (sub.cancelAtPeriodEnd && ['ACTIVE', 'TRIALING'].includes(sub.status)) {
    await sub.update({ cancelAtPeriodEnd: false, cancelledAt: null });
    await SubscriptionHistory.create({
      organizationId,
      subscriptionId: sub.id,
      eventType: 'REACTIVATED',
      actorUserId,
      summary: 'Cancelled-at-period-end flag cleared; subscription reactivated'
    });
    return sub;
  }

  throw new AppError('Only subscriptions scheduled for end-of-period cancellation can be reactivated without new payment', 409, 'REACTIVATION_NOT_ALLOWED');
}

export async function checkAndGetUsage(organizationId, featureCode) {
  const ent = await SubscriptionEntitlement.findOne({ where: { organizationId, featureCode } });
  const usage = await SubscriptionUsageRecord.findOne({
    where: { organizationId, featureCode, periodKey: 'current' }
  });
  const usedValue = Number(usage?.usedValue || 0);
  const limitValue = ent?.limitValue !== null && ent?.limitValue !== undefined ? Number(ent.limitValue) : null;
  const unlimited = limitValue === -1;
  const enabled = Boolean(ent?.enabled);
  const withinLimit = enabled && (unlimited || limitValue === null || usedValue < limitValue);

  return {
    featureCode,
    enabled,
    usedValue,
    limitValue,
    unlimited,
    withinLimit,
    unit: ent?.unit || null
  };
}

export async function recordUsageDelta({ organizationId, featureCode, delta, eventId }) {
  if (eventId) {
    const dup = await ProcessedEvent.findByPk(eventId);
    if (dup) return { duplicate: true };
  }

  return sequelize.transaction(async (transaction) => {
    let usage = await SubscriptionUsageRecord.findOne({
      where: { organizationId, featureCode, periodKey: 'current' },
      transaction
    });
    if (!usage) {
      usage = await SubscriptionUsageRecord.create(
        { organizationId, featureCode, periodKey: 'current', usedValue: Math.max(0, Number(delta)), lastEventId: eventId || null },
        { transaction }
      );
    } else {
      const nextVal = Math.max(0, Number(usage.usedValue) + Number(delta));
      await usage.update({ usedValue: nextVal, lastEventId: eventId || usage.lastEventId }, { transaction });
    }
    if (eventId) {
      await ProcessedEvent.create({ eventId, eventType: `usage.${featureCode}` }, { transaction });
    }
    return { duplicate: false, usedValue: Number(usage.usedValue) };
  });
}
