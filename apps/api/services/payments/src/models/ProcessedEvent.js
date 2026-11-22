import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class ProcessedEvent extends Model {}

ProcessedEvent.init(
  {
    event_id: {
      type: DataTypes.STRING(64),
      primaryKey: true,
      allowNull: false
    },
    event_type: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    processed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize,
    modelName: 'ProcessedEvent',
    tableName: 'processed_events',
    underscored: true,
    timestamps: false
  }
);
