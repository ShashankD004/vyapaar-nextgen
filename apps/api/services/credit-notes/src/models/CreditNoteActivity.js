import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CreditNoteActivity = sequelize.define(
  'CreditNoteActivity',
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
    activity_type: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    performed_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'credit_note_activities',
    underscored: true,
    timestamps: true
  }
);
