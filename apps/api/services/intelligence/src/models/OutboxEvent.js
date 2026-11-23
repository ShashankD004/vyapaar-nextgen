import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OutboxEvent extends Model {}

OutboxEvent.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    event_type: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    routing_key: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    aggregate_type: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    aggregate_id: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(20),
      defaultValue: 'pending',
      allowNull: false
    },
    retry_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'outbox_events',
    timestamps: true,
    updatedAt: false,
    createdAt: 'created_at',
    underscored: true
  }
);
