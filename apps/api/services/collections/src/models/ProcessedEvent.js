import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class ProcessedEvent extends Model {}

ProcessedEvent.init(
  {
    event_id: {
      type: DataTypes.STRING(128),
      primaryKey: true,
      allowNull: false
    },
    consumer_name: {
      type: DataTypes.STRING(64),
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
    tableName: 'processed_events',
    underscored: true,
    timestamps: false
  }
);
