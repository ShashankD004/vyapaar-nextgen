/**
 * Intelligence Microservice Constants & Domain Enums
 */

export const RISK_BANDS = Object.freeze({
  LOW: 'low',           // 0 - 25
  MEDIUM: 'medium',     // 26 - 50
  HIGH: 'high',         // 51 - 75
  CRITICAL: 'critical'  // 76 - 100
});

export const RECOMMENDATION_TYPES = Object.freeze({
  ESCALATE_PRIORITY: 'escalate_priority',
  SEND_DEMAND_LETTER: 'send_demand_letter',
  OFFER_PAYMENT_PLAN: 'offer_payment_plan',
  HALT_CREDIT: 'halt_credit',
  FOLLOW_UP_PROMISE: 'follow_up_promise',
  APPLY_DISCOUNT: 'apply_discount',
  SCHEDULE_CALL: 'schedule_call'
});

export const RECOMMENDATION_STATUSES = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DISMISSED: 'dismissed',
  DEFERRED: 'deferred',
  COMPLETED: 'completed'
});

export const FORECAST_PERIODS = Object.freeze({
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly'
});

export const DEFAULT_CURRENCY = 'INR';

export const DOMAIN_EVENTS = Object.freeze({
  RISK_ASSESSED: 'vyapaar.intelligence.risk_assessed',
  FORECAST_GENERATED: 'vyapaar.intelligence.forecast_generated',
  RECOMMENDATION_CREATED: 'vyapaar.intelligence.recommendation_created',
  RECOMMENDATION_ACTED: 'vyapaar.intelligence.recommendation_acted'
});

export const ROUTING_KEYS = Object.freeze({
  RISK_ASSESSED: 'intelligence.risk_assessed.v1',
  FORECAST_GENERATED: 'intelligence.forecast_generated.v1',
  RECOMMENDATION_CREATED: 'intelligence.recommendation_created.v1',
  RECOMMENDATION_ACTED: 'intelligence.recommendation_acted.v1'
});
