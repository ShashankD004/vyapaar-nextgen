import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const InvoiceLine = sequelize.define(
  'InvoiceLine',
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
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    line_number: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    product_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    sku_snapshot: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    name_snapshot: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    description_snapshot: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    hsn_sac_snapshot: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    unit_code_snapshot: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    quantity: {
      type: DataTypes.DECIMAL(18, 4),
      allowNull: false
    },
    unit_price: {
      type: DataTypes.DECIMAL(18, 4),
      allowNull: false
    },
    discount_type: {
      type: DataTypes.ENUM('none', 'percentage', 'fixed'),
      allowNull: false,
      defaultValue: 'none'
    },
    discount_value: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    discount_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    taxable_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    tax_rate: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    tax_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    line_total: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    product_snapshot: {
      type: DataTypes.JSON,
      allowNull: true
    }
  },
  {
    tableName: 'invoice_lines',
    underscored: true,
    timestamps: true
  }
);
