import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { ACTIVITY_CHANNELS, ACTIVITY_TYPES } from '../constants/collections.constants.js';

export class CollectionActivity extends Model {}

CollectionActivity.init(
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
    collection_case_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    activity_type: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: ACTIVITY_TYPES.INTERNAL_NOTE
    },
    channel: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: ACTIVITY_CHANNELS.SYSTEM
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    outcome: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    performed_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    performed_by_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    activity_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize,
    tableName: 'collection_activities',
    underscored: true,
    timestamps: true,
    updatedAt: false
  }
);
