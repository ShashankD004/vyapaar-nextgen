import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { DEFAULT_CURRENCY, PROMISE_SOURCES, PROMISE_STATUSES } from '../constants/collections.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class CollectionPromise extends Model {}

CollectionPromise.init(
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
    collection_case_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    promised_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      get() {
        const val = this.getDataValue('promised_amount');
        if (val === null || val === undefined) return val;
        const cur = this.getDataValue('currency') || DEFAULT_CURRENCY;
        return formatMoney(val, getCurrencyPrecision(cur));
      }
    },
    fulfilled_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0,
      get() {
        const val = this.getDataValue('fulfilled_amount');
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
    promised_payment_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    promise_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: PROMISE_STATUSES.PENDING
    },
    promise_source: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: PROMISE_SOURCES.PHONE_CALL
    },
    received_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    evaluated_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'collection_promises',
    underscored: true,
    timestamps: true
  }
);
