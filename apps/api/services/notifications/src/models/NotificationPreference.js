import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { DEFAULT_ENABLED_CATEGORIES } from '../constants/notifications.constants.js';

export const NotificationPreference = sequelize.define(
  'NotificationPreference',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: false
    },
    enabled_categories: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [...DEFAULT_ENABLED_CATEGORIES]
    },
    min_priority: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'low'
    },
    in_app_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    sound_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    quiet_hours_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    quiet_hours_start: {
      type: DataTypes.STRING,
      allowNull: true
    },
    quiet_hours_end: {
      type: DataTypes.STRING,
      allowNull: true
    }
  },
  {
    tableName: 'notification_preferences',
    underscored: true,
    timestamps: true
  }
);
