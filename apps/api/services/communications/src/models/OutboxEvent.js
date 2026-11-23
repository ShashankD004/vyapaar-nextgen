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
    aggregate_type: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    aggregate_id: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    event_type: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false
    },
    published: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    published_at: {
      type: DataTypes.DATE,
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
