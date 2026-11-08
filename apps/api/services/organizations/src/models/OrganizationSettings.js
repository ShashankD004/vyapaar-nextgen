import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OrganizationSettings extends Model {}

OrganizationSettings.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'organizations',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    default_currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'INR',
      allowNull: false
    },
    timezone: {
      type: DataTypes.STRING(50),
      defaultValue: 'Asia/Kolkata',
      allowNull: false
    },
    date_format: {
      type: DataTypes.STRING(20),
      defaultValue: 'DD/MM/YYYY',
      allowNull: false
    },
    fiscal_year_start_month: {
      type: DataTypes.INTEGER,
      defaultValue: 4,
      allowNull: false,
      validate: {
        min: 1,
        max: 12
      }
    },
    default_language: {
      type: DataTypes.STRING(10),
      defaultValue: 'en',
      allowNull: false
    },
    notification_preferences: {
      type: DataTypes.JSON,
      defaultValue: { email: true, inApp: true },
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'organization_settings',
    timestamps: true,
    underscored: true
  }
);

