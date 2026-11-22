import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export const ReconciliationException = sequelize.define(
  'ReconciliationException',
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
    reconciliation_session_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    bank_transaction_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    payment_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    exception_type: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    severity: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'medium'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    discrepancy_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true,
      get() {
        const val = this.getDataValue('discrepancy_amount');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: DEFAULT_CURRENCY
    },
    resolution_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'open'
    },
    resolution_notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    assigned_to: {
      type: DataTypes.UUID,
      allowNull: true
    },
    resolved_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    resolved_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    tableName: 'reconciliation_exceptions',
    underscored: true,
    timestamps: true
  }
);
