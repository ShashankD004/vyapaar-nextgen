import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { ALLOCATION_STATUSES, DEFAULT_CURRENCY } from '../constants/payment.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class PaymentAllocation extends Model {}

PaymentAllocation.init(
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
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invoice_number_snapshot: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    allocated_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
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
    allocation_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: ALLOCATION_STATUSES.ACTIVE,
      validate: {
        isIn: [Object.values(ALLOCATION_STATUSES)]
      }
    },
    allocated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    allocated_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    reversed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    reversed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    reversal_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'PaymentAllocation',
    tableName: 'payment_allocations',
    underscored: true,
    timestamps: true
  }
);
