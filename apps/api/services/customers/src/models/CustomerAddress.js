import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerAddress extends Model {}

CustomerAddress.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    address_type: {
      type: DataTypes.ENUM('billing', 'shipping', 'office', 'other'),
      allowNull: false,
      defaultValue: 'billing'
    },
    address_line_1: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    address_line_2: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    state: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    postal_code: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'IN'
    },
    is_default: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
  },
  {
    sequelize,
    tableName: 'customer_addresses',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['organization_id', 'customer_id'],
        name: 'addresses_org_customer_idx'
      },
      {
        fields: ['customer_id', 'address_type', 'is_default'],
        name: 'addresses_customer_type_default_idx'
      }
    ]
  }
);
