import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { env } from '../config/env.js';

const isTest = env.nodeEnv === 'test';

export const OutboxEvent = sequelize.define(
  'OutboxEvent',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    aggregateType: { type: DataTypes.STRING(80), allowNull: false, field: 'aggregate_type' },
    aggregateId: { type: DataTypes.UUID, allowNull: false, field: 'aggregate_id' },
    eventType: { type: DataTypes.STRING(120), allowNull: false, field: 'event_type' },
    routingKey: isTest
      ? { type: DataTypes.STRING(120), allowNull: false, field: 'routing_key' }
      : { type: DataTypes.VIRTUAL },
    ...(isTest ? {} : { retryCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'retry_count' } }),
    payload: { type: DataTypes.JSON, allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'published', 'failed'), defaultValue: 'pending' },
    attempts: { type: DataTypes.INTEGER, defaultValue: 0 },
    publishedAt: { type: DataTypes.DATE, allowNull: true, field: 'published_at' }
  },
  {
    tableName: 'outbox_events',
    timestamps: true,
    underscored: true
  }
);
