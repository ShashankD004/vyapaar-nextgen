import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export const BankTransaction = sequelize.define(
  'BankTransaction',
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
    statement_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    bank_account_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    external_transaction_id: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    transaction_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    value_date: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    normalized_description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    transaction_reference: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    counterparty_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    credit_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('credit_amount');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    debit_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('debit_amount');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      get() {
        const val = this.getDataValue('amount');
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
    transaction_type: {
      type: DataTypes.STRING(16),
      allowNull: false
    },
    transaction_hash: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    matching_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'unmatched'
    }
  },
  {
    tableName: 'bank_transactions',
    underscored: true,
    timestamps: true
  }
);
