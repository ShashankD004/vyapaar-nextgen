import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { CHANNELS, COMMUNICATION_CATEGORIES, COMMUNICATION_STATUSES, LANGUAGES } from '../constants/communications.constants.js';

export class CommunicationRequest extends Model {}

CommunicationRequest.init(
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
    customer_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    communication_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    recipient_name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    recipient_address: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    channel: {
      type: DataTypes.STRING(32),
      allowNull: false,
      validate: {
        isIn: [Object.values(CHANNELS)]
      }
    },
    communication_type: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    communication_category: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: COMMUNICATION_CATEGORIES.TRANSACTIONAL
    },
    template_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    template_version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    language: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: LANGUAGES.EN
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    rendered_content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    content_reference: {
      type: DataTypes.JSON,
      allowNull: true
    },
    communication_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: COMMUNICATION_STATUSES.PENDING
    },
    provider_name: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    provider_message_id: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    scheduled_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    submitted_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    delivered_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    failed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    failure_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    retry_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    max_retries: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 3
    },
    next_retry_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    correlation_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    idempotency_key: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'communication_requests',
    underscored: true,
    timestamps: true
  }
);
