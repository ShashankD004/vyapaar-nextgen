import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Notification = sequelize.define(
  'Notification',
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
    recipient_id: {
      type: DataTypes.STRING,
      allowNull: false
    },
    category: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'system'
    },
    priority: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'normal'
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    action_url: {
      type: DataTypes.STRING,
      allowNull: true
    },
    resource_type: {
      type: DataTypes.STRING,
      allowNull: true
    },
    resource_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'unread'
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    archived_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    data: {
      type: DataTypes.JSON,
      allowNull: true
    },
    source_event_id: {
      type: DataTypes.STRING,
      allowNull: true
    }
  },
  {
    tableName: 'notifications',
    underscored: true,
    timestamps: true
  }
);
