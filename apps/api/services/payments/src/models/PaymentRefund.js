import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { REFUND_STATUSES } from '../constants/payment.constants.js';
import { formatMoney } from '@vyapaar/shared';

export class PaymentRefund extends Model {}

PaymentRefund.init(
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
    refund_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    refund_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      get() {
        const val = this.getDataValue('refund_amount');
        if (val === null || val === undefined) return val;
        return formatMoney(val, 2);
      }
    },
    refund_reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    refund_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: REFUND_STATUSES.COMPLETED
    },
    refunded_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    refunded_by: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: 'PaymentRefund',
    tableName: 'payment_refunds',
    underscored: true,
    timestamps: true
  }
);
