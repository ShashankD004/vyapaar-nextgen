import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { PAYMENT_METHODS, PAYMENT_STATUSES, DEFAULT_CURRENCY } from '../constants/payment.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class Payment extends Model {}

Payment.init(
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
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_name_snapshot: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    customer_name: {
      type: DataTypes.VIRTUAL
    },
    payment_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    external_reference: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    bank_reference: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    payment_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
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
    allocated_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: '0.00',
      get() {
        const val = this.getDataValue('allocated_amount');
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
    payment_method: {
      type: DataTypes.STRING(32),
      allowNull: false,
      validate: {
        isIn: [Object.values(PAYMENT_METHODS)]
      }
    },
    payment_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: PAYMENT_STATUSES.UNALLOCATED,
      validate: {
        isIn: [Object.values(PAYMENT_STATUSES)]
      }
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    idempotency_key: {
      type: DataTypes.STRING(128),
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
    sequelize,
    modelName: 'Payment',
    tableName: 'payments',
    underscored: true,
    timestamps: true
  }
);
