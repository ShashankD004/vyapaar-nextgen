import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformFeatureFlag = sequelize.define(
  'PlatformFeatureFlag',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    flagKey: { type: DataTypes.STRING(100), allowNull: false, unique: true, field: 'flag_key' },
    name: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    isEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_enabled' },
    rolloutPercent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'rollout_percent' },
    targetOrganizations: { type: DataTypes.JSON, allowNull: false, defaultValue: [], field: 'target_organizations' },
    targetEnvironments: { type: DataTypes.JSON, allowNull: false, defaultValue: ['production', 'staging', 'development'], field: 'target_environments' },
    version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    activeFrom: { type: DataTypes.DATE, allowNull: true, field: 'active_from' },
    expiresAt: { type: DataTypes.DATE, allowNull: true, field: 'expires_at' },
    updatedBy: { type: DataTypes.UUID, allowNull: true, field: 'updated_by' }
  },
  { tableName: 'platform_feature_flags', timestamps: true, underscored: true }
);
