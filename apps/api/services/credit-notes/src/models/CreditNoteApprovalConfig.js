import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CreditNoteApprovalConfig = sequelize.define(
  'CreditNoteApprovalConfig',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true
    },
    auto_approve_threshold: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '10000.00'
    },
    require_dual_control: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    updated_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'credit_note_approval_configs',
    underscored: true,
    timestamps: true
  }
);
