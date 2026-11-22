import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';

export const BankAccount = sequelize.define(
  'BankAccount',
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
    account_name: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    bank_name: {
      type: DataTypes.STRING(128),
      allowNull: false
    },
    account_identifier_masked: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    account_number_hash: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    account_currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: DEFAULT_CURRENCY
    },
    account_type: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'current'
    },
    account_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'active'
    },
    current_balance: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('current_balance');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('account_currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    notes: {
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
    tableName: 'bank_accounts',
    underscored: true,
    timestamps: true
  }
);
