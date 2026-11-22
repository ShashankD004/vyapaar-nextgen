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
    event_type: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    aggregate_type: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    aggregate_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'pending'
    },
    retry_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    error: {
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
