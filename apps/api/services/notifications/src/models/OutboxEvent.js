import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const OutboxEvent = sequelize.define(
  'OutboxEvent',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    aggregate_type: {
      type: DataTypes.STRING,
      allowNull: false
    },
    aggregate_id: {
      type: DataTypes.STRING,
      allowNull: false
    },
    event_type: {
      type: DataTypes.STRING,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: 'PENDING',
      allowNull: false
    },
    retry_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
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
