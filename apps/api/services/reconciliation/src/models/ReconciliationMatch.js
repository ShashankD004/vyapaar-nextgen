import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export const ReconciliationMatch = sequelize.define(
  'ReconciliationMatch',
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
      allowNull: false
    },
    payment_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    payment_reference_snapshot: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    match_type: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'auto'
    },
    matched_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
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
    confidence_score: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 100
    },
    rule_applied: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    match_reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    scoring_breakdown: {
      type: DataTypes.JSON,
      allowNull: true
    },
    match_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'suggested'
    },
    matched_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    matched_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    approved_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    reversal_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    reversed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    reversed_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    tableName: 'reconciliation_matches',
    underscored: true,
    timestamps: true
  }
);
