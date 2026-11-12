import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const OutboxEvent = sequelize.define(
  'OutboxEvent',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    event_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true
    },
    event_type: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    aggregate_type: {
      type: DataTypes.STRING(60),
      allowNull: false
    },
    aggregate_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'published', 'failed'),
      allowNull: false,
      defaultValue: 'pending'
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    last_error: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    published_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    tableName: 'outbox_events',
    underscored: true,
    timestamps: true
  }
);
