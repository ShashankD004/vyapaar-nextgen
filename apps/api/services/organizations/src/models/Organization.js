import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Organization extends Model {}

Organization.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    legal_name: {
      type: DataTypes.STRING(200),
      allowNull: true
    },
    organization_code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    business_email: {
      type: DataTypes.STRING(255),
      allowNull: true,
      validate: {
        isEmail: true
      }
    },
    business_phone: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    website: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    gstin: {
      type: DataTypes.STRING(15),
      allowNull: true
    },
    business_address: {
      type: DataTypes.JSON,
      allowNull: true
    },
    country: {
      type: DataTypes.STRING(10),
      defaultValue: 'IN',
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('active', 'suspended', 'archived'),
      defaultValue: 'active',
      allowNull: false
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'organizations',
    timestamps: true,
    underscored: true
  }
);

