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
      defaultValue: 'pending',
      allowNull: false
    },
    retry_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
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
        name: 'outbox_status_created_idx'
      }
    ]
  }
);

