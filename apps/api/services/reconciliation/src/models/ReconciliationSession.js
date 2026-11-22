import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export const ReconciliationSession = sequelize.define(
  'ReconciliationSession',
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
    bank_account_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    statement_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    session_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    period_start: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    period_end: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    total_bank_transactions: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    matched_transactions: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    unmatched_transactions: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    discrepancy_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    total_statement_credits: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('total_statement_credits');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    total_statement_debits: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('total_statement_debits');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    matched_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('matched_amount');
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
    reconciliation_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'draft'
    },
    started_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    completed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    approved_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    approval_notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    updated_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'reconciliation_sessions',
    underscored: true,
    timestamps: true
  }
);
