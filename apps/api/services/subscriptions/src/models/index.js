import { sequelize } from '../config/database.js';
import { SubscriptionPlan } from './SubscriptionPlan.js';
import { Subscription } from './Subscription.js';
import { SubscriptionEntitlement } from './SubscriptionEntitlement.js';
import { SubscriptionUsageRecord } from './SubscriptionUsageRecord.js';
import { SubscriptionBillingRecord } from './SubscriptionBillingRecord.js';
import { SubscriptionHistory } from './SubscriptionHistory.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

SubscriptionPlan.hasMany(Subscription, { foreignKey: 'planId', as: 'subscriptions' });
Subscription.belongsTo(SubscriptionPlan, { foreignKey: 'planId', as: 'plan' });

Subscription.hasMany(SubscriptionEntitlement, { foreignKey: 'subscriptionId', as: 'entitlements' });
Subscription.hasMany(SubscriptionBillingRecord, { foreignKey: 'subscriptionId', as: 'billingRecords' });
Subscription.hasMany(SubscriptionHistory, { foreignKey: 'subscriptionId', as: 'history' });

export {
  sequelize,
  SubscriptionPlan,
  Subscription,
  SubscriptionEntitlement,
  SubscriptionUsageRecord,
  SubscriptionBillingRecord,
  SubscriptionHistory,
  OutboxEvent,
  ProcessedEvent
};
