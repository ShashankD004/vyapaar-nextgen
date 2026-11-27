import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CreditNoteApplication = sequelize.define(
  'CreditNoteApplication',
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
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    applied_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    applied_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    applied_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    idempotency_key: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    tableName: 'credit_note_applications',
    underscored: true,
    timestamps: true
  }
);
