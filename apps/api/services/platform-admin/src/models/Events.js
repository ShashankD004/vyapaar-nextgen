import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const OutboxEvent = sequelize.define(
  'OutboxEvent',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    aggregateType: { type: DataTypes.STRING(80), allowNull: false, field: 'aggregate_type' },
    aggregateId: { type: DataTypes.UUID, allowNull: false, field: 'aggregate_id' },
    eventType: { type: DataTypes.STRING(120), allowNull: false, field: 'event_type' },
    routingKey: { type: DataTypes.STRING(120), allowNull: false, field: 'routing_key' },
    payload: { type: DataTypes.JSON, allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'published', 'failed'), defaultValue: 'pending' },
    attempts: { type: DataTypes.INTEGER, defaultValue: 0 },
    publishedAt: { type: DataTypes.DATE, allowNull: true, field: 'published_at' }
  },
  { tableName: 'outbox_events', timestamps: true, underscored: true }
);

export const ProcessedEvent = sequelize.define(
  'ProcessedEvent',
  {
    eventId: { type: DataTypes.STRING(128), primaryKey: true, field: 'event_id' },
    eventType: { type: DataTypes.STRING(120), allowNull: false, field: 'event_type' },
    processedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'processed_at' }
  },
  { tableName: 'processed_events', timestamps: false, underscored: true }
);
