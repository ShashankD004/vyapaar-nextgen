import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { CHANNELS, LANGUAGES } from '../constants/communications.constants.js';

export class CommunicationTemplate extends Model {}

CommunicationTemplate.init(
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
    template_name: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    template_code: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    channel: {
      type: DataTypes.STRING(32),
      allowNull: false,
      validate: {
        isIn: [Object.values(CHANNELS)]
      }
    },
    purpose: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    subject_template: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    body_template: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    language: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: LANGUAGES.EN
    },
    template_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'active'
    },
    provider_template_id: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    required_variables: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: []
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'communication_templates',
    underscored: true,
    timestamps: true
  }
);
