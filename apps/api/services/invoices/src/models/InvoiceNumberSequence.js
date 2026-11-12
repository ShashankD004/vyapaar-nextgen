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
    numbering_format: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: '{PREFIX}-{SEQ}'
    },
    padding_length: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 6
    },
    reset_policy: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'never'
    },
    financial_year: {
      type: DataTypes.STRING(16),
      allowNull: true
    },
    last_reset_period: {
      type: DataTypes.STRING(24),
      allowNull: true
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
