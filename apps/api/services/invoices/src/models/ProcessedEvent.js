import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProcessedEvent = sequelize.define(
  'ProcessedEvent',
  {
    event_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    event_type: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    processed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'processed_events',
    underscored: true,
    timestamps: false
  }
);
