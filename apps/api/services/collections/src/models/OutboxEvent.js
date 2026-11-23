import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OutboxEvent extends Model {}

OutboxEvent.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    topic: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    routing_key: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'pending'
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    last_error: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'outbox_events',
    underscored: true,
    timestamps: true
  }
);
