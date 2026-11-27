import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProcessedEvent = sequelize.define(
  'ProcessedEvent',
  {
    eventId: { type: DataTypes.STRING(128), primaryKey: true, field: 'event_id' },
    eventType: { type: DataTypes.STRING(120), allowNull: false, field: 'event_type' },
    processedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'processed_at' }
  },
  {
    tableName: 'processed_events',
    timestamps: false,
    underscored: true
  }
);
