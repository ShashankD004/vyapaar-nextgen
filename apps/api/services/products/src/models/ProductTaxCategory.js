import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductTaxCategory = sequelize.define(
  'ProductTaxCategory',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    code: {
      type: DataTypes.STRING(40),
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    tax_rate: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    tax_type: {
      type: DataTypes.ENUM('gst', 'exempt', 'zero_rated', 'custom'),
      allowNull: false,
      defaultValue: 'gst'
    },
    is_system: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    status: {
      type: DataTypes.ENUM('active', 'archived'),
      allowNull: false,
      defaultValue: 'active'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'product_tax_categories',
    underscored: true,
    timestamps: true
  }
);
