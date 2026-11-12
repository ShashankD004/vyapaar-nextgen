import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const InvoiceStatusHistory = sequelize.define(
  'InvoiceStatusHistory',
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
    from_status: {
      type: DataTypes.STRING(30),
      allowNull: true
    },
    to_status: {
      type: DataTypes.STRING(30),
      allowNull: false
    },
    reason: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    changed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    changed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'invoice_status_history',
    underscored: true,
    timestamps: true
  }
);
