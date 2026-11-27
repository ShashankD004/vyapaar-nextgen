import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CreditNoteTaxSnapshot = sequelize.define(
  'CreditNoteTaxSnapshot',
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
    credit_note_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    tax_component: {
      type: DataTypes.STRING(20),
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
    tableName: 'credit_note_tax_snapshots',
    underscored: true,
    timestamps: true
  }
);
