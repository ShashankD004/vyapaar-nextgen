import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Product = sequelize.define(
  'Product',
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
    sku: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    normalized_name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    product_type: {
      type: DataTypes.ENUM('good', 'service'),
      allowNull: false,
      defaultValue: 'good'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    category_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    subcategory_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    unit_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    tax_category_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    hsn_sac_code: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    selling_price: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    purchase_cost: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: 'INR'
    },
    is_tax_inclusive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    status: {
      type: DataTypes.ENUM('active', 'archived'),
      allowNull: false,
      defaultValue: 'active'
    },
    track_inventory: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    reorder_level: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    archived_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    archived_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    updated_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'products',
    underscored: true,
    timestamps: true
  }
);
