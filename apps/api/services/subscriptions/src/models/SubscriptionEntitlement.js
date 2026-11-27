import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SubscriptionEntitlement = sequelize.define(
  'SubscriptionEntitlement',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    subscriptionId: { type: DataTypes.UUID, allowNull: false, field: 'subscription_id' },
    featureCode: { type: DataTypes.STRING(80), allowNull: false, field: 'feature_code' },
    enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    limitValue: { type: DataTypes.BIGINT, allowNull: true, field: 'limit_value' }, // -1 indicates unlimited
    unit: { type: DataTypes.STRING(30), allowNull: true },
    effectiveFrom: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'effective_from' },
    effectiveUntil: { type: DataTypes.DATE, allowNull: true, field: 'effective_until' },
    sourcePlanVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, field: 'source_plan_version' },
    isOverride: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_override' }
  },
  {
    tableName: 'subscription_entitlements',
    timestamps: true,
    underscored: true,
    indexes: [{ unique: true, fields: ['organization_id', 'feature_code'] }]
  }
);
