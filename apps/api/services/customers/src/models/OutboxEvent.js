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
    event_type: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    aggregate_type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    aggregate_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'published', 'failed'),
      allowNull: false,
      defaultValue: 'pending'
    },
    retry_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    error: {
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
    tableName: 'outbox_events',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['status', 'created_at'],
        name: 'customer_outbox_status_created_idx'
      }
    ]
  }
);
