import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { REVERSAL_STATUSES, DEFAULT_CURRENCY } from '../constants/payment.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class PaymentReversal extends Model {}

PaymentReversal.init(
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
    payment_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    reversal_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    reversal_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      get() {
        const val = this.getDataValue('reversal_amount');
        if (val === null || val === undefined) return val;
        return formatMoney(val, 2);
      }
    },
    reversal_reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    reversal_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: REVERSAL_STATUSES.COMPLETED
    },
    reversed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    reversed_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    external_reference: {
      type: DataTypes.STRING(128),
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'PaymentReversal',
    tableName: 'payment_reversals',
    underscored: true,
    timestamps: true
  }
);
