import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerContact extends Model {}

CustomerContact.init(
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
    contact_name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    designation: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    phone: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    alternate_phone: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    is_primary: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive'),
      allowNull: false,
      defaultValue: 'active'
    }
  },
  {
    sequelize,
    tableName: 'customer_contacts',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['organization_id', 'customer_id'],
        name: 'contacts_org_customer_idx'
      },
      {
        fields: ['customer_id', 'is_primary'],
        name: 'contacts_customer_primary_idx'
      }
    ]
  }
);
