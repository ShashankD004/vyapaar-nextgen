import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SubscriptionPlan = sequelize.define(
  'SubscriptionPlan',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    planCode: { type: DataTypes.STRING(60), allowNull: false, unique: true, field: 'plan_code' },
    name: { type: DataTypes.STRING(120), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    billingInterval: {
      type: DataTypes.ENUM('monthly', 'quarterly', 'half_yearly', 'annually'),
      allowNull: false,
      defaultValue: 'monthly',
      field: 'billing_interval'
    },
    billingIntervalCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, field: 'billing_interval_count' },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
    basePrice: { type: DataTypes.DECIMAL(18, 2), allowNull: false, field: 'base_price' },
    taxRatePercent: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 18.0, field: 'tax_rate_percent' },
    trialDays: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 14, field: 'trial_days' },
    version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    isPublic: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_public' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    isCustomPlan: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_custom_plan' },
    features: { type: DataTypes.JSON, allowNull: false, defaultValue: {} }
  },
  {
    tableName: 'subscription_plans',
    timestamps: true,
    underscored: true
  }
);
