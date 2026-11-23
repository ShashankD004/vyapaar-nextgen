import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProcessedEvent = sequelize.define(
  'ProcessedEvent',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    event_id: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    handler_name: {
      type: DataTypes.STRING,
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
    timestamps: true
  }
);
