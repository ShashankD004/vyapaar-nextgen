import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SubscriptionUsageRecord = sequelize.define(
  'SubscriptionUsageRecord',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    featureCode: { type: DataTypes.STRING(80), allowNull: false, field: 'feature_code' },
    periodKey: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'current', field: 'period_key' },
    usedValue: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0, field: 'used_value' },
    lastEventId: { type: DataTypes.STRING(128), allowNull: true, field: 'last_event_id' }
  },
  {
    tableName: 'subscription_usage_records',
    timestamps: true,
    underscored: true,
    indexes: [{ unique: true, fields: ['organization_id', 'feature_code', 'period_key'] }]
  }
);
