import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Subscription = sequelize.define(
  'Subscription',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    planId: { type: DataTypes.UUID, allowNull: false, field: 'plan_id' },
    planCode: { type: DataTypes.STRING(60), allowNull: false, field: 'plan_code' },
    status: {
      type: DataTypes.ENUM(
        'PENDING_ACTIVATION',
        'TRIALING',
        'ACTIVE',
        'PAST_DUE',
        'PAUSED',
        'CANCELLED',
        'EXPIRED'
      ),
      allowNull: false,
      defaultValue: 'PENDING_ACTIVATION'
    },
    billingInterval: { type: DataTypes.STRING(24), allowNull: false, field: 'billing_interval' },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
    basePriceSnapshot: { type: DataTypes.DECIMAL(18, 2), allowNull: false, field: 'base_price_snapshot' },
    discountAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0, field: 'discount_amount' },
    taxAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0, field: 'tax_amount' },
    totalAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, field: 'total_amount' },
    trialStartAt: { type: DataTypes.DATE, allowNull: true, field: 'trial_start_at' },
    trialEndAt: { type: DataTypes.DATE, allowNull: true, field: 'trial_end_at' },
    currentPeriodStart: { type: DataTypes.DATE, allowNull: true, field: 'current_period_start' },
    currentPeriodEnd: { type: DataTypes.DATE, allowNull: true, field: 'current_period_end' },
    nextBillingAt: { type: DataTypes.DATE, allowNull: true, field: 'next_billing_at' },
    cancelAtPeriodEnd: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'cancel_at_period_end' },
    cancelledAt: { type: DataTypes.DATE, allowNull: true, field: 'cancelled_at' },
    endedAt: { type: DataTypes.DATE, allowNull: true, field: 'ended_at' },
    paymentStatus: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'PENDING', field: 'payment_status' },
    scheduledDowngradePlanCode: { type: DataTypes.STRING(60), allowNull: true, field: 'scheduled_downgrade_plan_code' }
  },
  {
    tableName: 'subscriptions',
    timestamps: true,
    underscored: true,
    indexes: [{ fields: ['organization_id', 'status'] }]
  }
);
