import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const InvoiceTaxSnapshot = sequelize.define(
  'InvoiceTaxSnapshot',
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
    tax_component: {
      type: DataTypes.STRING(30),
      allowNull: false
    },
    tax_rate: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: false
    },
    taxable_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    tax_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    }
  },
  {
    tableName: 'invoice_tax_snapshots',
    underscored: true,
    timestamps: true
  }
);
