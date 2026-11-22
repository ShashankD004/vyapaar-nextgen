import { Payment } from './Payment.js';
import { PaymentAllocation } from './PaymentAllocation.js';
import { PaymentReversal } from './PaymentReversal.js';
import { PaymentRefund } from './PaymentRefund.js';
import { PaymentActivity } from './PaymentActivity.js';
import { PaymentReferenceSequence } from './PaymentReferenceSequence.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

// Model Relationships
Payment.hasMany(PaymentAllocation, {
  foreignKey: 'payment_id',
  as: 'allocations',
  onDelete: 'CASCADE'
});
PaymentAllocation.belongsTo(Payment, {
  foreignKey: 'payment_id',
  as: 'payment'
});

Payment.hasMany(PaymentReversal, {
  foreignKey: 'payment_id',
  as: 'reversals',
  onDelete: 'CASCADE'
});
PaymentReversal.belongsTo(Payment, {
  foreignKey: 'payment_id',
  as: 'payment'
});

Payment.hasMany(PaymentRefund, {
  foreignKey: 'payment_id',
  as: 'refunds',
  onDelete: 'CASCADE'
});
PaymentRefund.belongsTo(Payment, {
  foreignKey: 'payment_id',
  as: 'payment'
});

Payment.hasMany(PaymentActivity, {
  foreignKey: 'payment_id',
  as: 'activities',
  onDelete: 'CASCADE'
});
PaymentActivity.belongsTo(Payment, {
  foreignKey: 'payment_id',
  as: 'payment'
});

export {
  Payment,
  PaymentAllocation,
  PaymentReversal,
  PaymentRefund,
  PaymentActivity,
  PaymentReferenceSequence,
  OutboxEvent,
  ProcessedEvent
};
