import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class ProcessedEvent extends Model {}

ProcessedEvent.init(
  {
    event_id: {
      type: DataTypes.STRING(255),
      primaryKey: true
    },
    consumer_name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    processed_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'processed_events',
    timestamps: false,
    underscored: true
  }
);
