import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export const BankStatement = sequelize.define(
  'BankStatement',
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
    statement_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    file_name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    file_hash: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    file_format: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'csv'
    },
    statement_start_date: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    statement_end_date: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    opening_balance: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true,
      get() {
        const val = this.getDataValue('opening_balance');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    closing_balance: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true,
      get() {
        const val = this.getDataValue('closing_balance');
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
    total_credit: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('total_credit');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    total_debit: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('total_debit');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    total_rows: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    imported_rows: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    duplicate_rows: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    invalid_rows: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    column_mapping: {
      type: DataTypes.JSON,
      allowNull: true
    },
    validation_errors: {
      type: DataTypes.JSON,
      allowNull: true
    },
    processing_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'uploaded'
    },
    reconciliation_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'unreconciled'
    },
    imported_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    imported_by: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    tableName: 'bank_statements',
    underscored: true,
    timestamps: true
  }
);
