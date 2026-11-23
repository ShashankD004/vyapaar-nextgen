import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { CHANNELS, COMMUNICATION_CATEGORIES, CONSENT_STATUSES } from '../constants/communications.constants.js';

export class CustomerCommunicationPreference extends Model {}

CustomerCommunicationPreference.init(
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
      allowNull: false
    },
    channel: {
      type: DataTypes.STRING(32),
      allowNull: false,
      validate: {
        isIn: [Object.values(CHANNELS)]
      }
    },
    communication_category: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: COMMUNICATION_CATEGORIES.TRANSACTIONAL
    },
    preference_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'opted_in'
    },
    consent_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: CONSENT_STATUSES.GRANTED
    },
    consent_source: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    consent_reference: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    consent_recorded_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    consent_revoked_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'customer_communication_preferences',
    underscored: true,
    timestamps: true
  }
);
