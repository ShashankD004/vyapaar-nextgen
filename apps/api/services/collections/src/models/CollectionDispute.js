import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { DEFAULT_CURRENCY, DISPUTE_STATUSES, DISPUTE_TYPES } from '../constants/collections.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class CollectionDispute extends Model {}

CollectionDispute.init(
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
    dispute_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    dispute_type: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: DISPUTE_TYPES.INCORRECT_AMOUNT
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    dispute_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      get() {
        const val = this.getDataValue('dispute_amount');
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
    dispute_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: DISPUTE_STATUSES.OPEN
    },
    resolution_notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    resolution_outcome: {
      type: DataTypes.STRING(32),
      allowNull: true
    },
    assigned_to: {
      type: DataTypes.UUID,
      allowNull: true
    },
    assigned_to_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    opened_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    resolved_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    resolved_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'collection_disputes',
    underscored: true,
    timestamps: true
  }
);
