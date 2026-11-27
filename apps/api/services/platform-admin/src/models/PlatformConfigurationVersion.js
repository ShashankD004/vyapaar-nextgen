import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformConfigurationVersion = sequelize.define(
  'PlatformConfigurationVersion',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    configurationId: { type: DataTypes.UUID, allowNull: false, field: 'configuration_id' },
    version: { type: DataTypes.INTEGER, allowNull: false },
    value: { type: DataTypes.JSON, allowNull: false },
    changedBy: { type: DataTypes.UUID, allowNull: true, field: 'changed_by' },
    reason: { type: DataTypes.TEXT, allowNull: true }
  },
  { tableName: 'platform_configuration_versions', timestamps: true, updatedAt: false, underscored: true }
);
