import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformFeatureFlagVersion = sequelize.define(
  'PlatformFeatureFlagVersion',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    flagId: { type: DataTypes.UUID, allowNull: false, field: 'flag_id' },
    version: { type: DataTypes.INTEGER, allowNull: false },
    snapshot: { type: DataTypes.JSON, allowNull: false },
    changedBy: { type: DataTypes.UUID, allowNull: true, field: 'changed_by' },
    reason: { type: DataTypes.TEXT, allowNull: true }
  },
  { tableName: 'platform_feature_flag_versions', timestamps: true, updatedAt: false, underscored: true }
);
