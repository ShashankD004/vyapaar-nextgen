import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformConfiguration = sequelize.define(
  'PlatformConfiguration',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    configKey: { type: DataTypes.STRING(120), allowNull: false, unique: true, field: 'config_key' },
    category: { type: DataTypes.STRING(60), allowNull: false, defaultValue: 'general' },
    scope: { type: DataTypes.ENUM('platform', 'environment', 'organization'), allowNull: false, defaultValue: 'platform' },
    valueType: { type: DataTypes.ENUM('string', 'number', 'boolean', 'json'), allowNull: false, defaultValue: 'string', field: 'value_type' },
    value: { type: DataTypes.JSON, allowNull: false },
    isSecret: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_secret' },
    description: { type: DataTypes.TEXT, allowNull: true },
    version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    updatedBy: { type: DataTypes.UUID, allowNull: true, field: 'updated_by' }
  },
  { tableName: 'platform_configurations', timestamps: true, underscored: true }
);
