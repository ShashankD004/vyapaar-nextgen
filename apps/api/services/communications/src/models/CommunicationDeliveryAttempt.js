import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { ATTEMPT_STATUSES } from '../constants/communications.constants.js';

export class CommunicationDeliveryAttempt extends Model {}

CommunicationDeliveryAttempt.init(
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
    communication_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    provider_name: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    provider_message_id: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    attempt_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    attempt_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: ATTEMPT_STATUSES.PENDING
    },
    attempted_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    delivered_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    failure_code: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    failure_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    provider_response: {
      type: DataTypes.JSON,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'communication_delivery_attempts',
    underscored: true,
    timestamps: true
  }
);
