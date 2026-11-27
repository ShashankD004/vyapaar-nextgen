import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CreditNoteNumberSequence = sequelize.define(
  'CreditNoteNumberSequence',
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
    financial_year: {
      type: DataTypes.STRING(16),
      allowNull: false
    },
    prefix: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'CN'
    },
    last_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  },
  {
    tableName: 'credit_note_number_sequences',
    underscored: true,
    timestamps: true
  }
);
