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
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    event_id: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true
    },
    event_type: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    aggregate_type: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: 'payment'
    },
    aggregate_id: {
      type: DataTypes.STRING(64),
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
    retry_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    last_error: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    published_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'OutboxEvent',
    tableName: 'outbox_events',
    underscored: true,
    timestamps: true
  }
);
