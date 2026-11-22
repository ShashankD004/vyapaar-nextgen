import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProcessedEvent = sequelize.define(
  'ProcessedEvent',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    event_id: {
      type: DataTypes.STRING(128),
      allowNull: false,
      unique: true
    },
    event_type: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    processed_at: {
      type: DataTypes.DATE,
      allowNull: false
    }
  },
  {
    tableName: 'processed_events',
    underscored: true,
    timestamps: true
  }
);
