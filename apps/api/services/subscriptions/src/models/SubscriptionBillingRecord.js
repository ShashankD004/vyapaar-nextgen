import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SubscriptionBillingRecord = sequelize.define(
  'SubscriptionBillingRecord',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    subscriptionId: { type: DataTypes.UUID, allowNull: false, field: 'subscription_id' },
    billingReference: { type: DataTypes.STRING(64), allowNull: false, unique: true, field: 'billing_reference' },
    planCode: { type: DataTypes.STRING(60), allowNull: false, field: 'plan_code' },
    periodStart: { type: DataTypes.DATE, allowNull: false, field: 'period_start' },
    periodEnd: { type: DataTypes.DATE, allowNull: false, field: 'period_end' },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
    baseAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, field: 'base_amount' },
    discountAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0, field: 'discount_amount' },
    taxAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0, field: 'tax_amount' },
    totalAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, field: 'total_amount' },
    paymentStatus: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'PENDING', field: 'payment_status' },
    paymentReference: { type: DataTypes.STRING(120), allowNull: true, field: 'payment_reference' },
    paymentEventId: { type: DataTypes.STRING(128), allowNull: true, field: 'payment_event_id' }
  },
  {
    tableName: 'subscription_billing_records',
    timestamps: true,
    underscored: true
  }
);
