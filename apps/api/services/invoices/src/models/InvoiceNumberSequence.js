import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const InvoiceNumberSequence = sequelize.define(
  'InvoiceNumberSequence',
  {
    organization_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    prefix: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'INV'
    },
    last_sequence: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'invoice_number_sequences',
    underscored: true,
    timestamps: false
  }
);
