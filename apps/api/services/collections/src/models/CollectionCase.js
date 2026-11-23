import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { CASE_STATUSES, CASE_TYPES, PRIORITIES, DEFAULT_CURRENCY } from '../constants/collections.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class CollectionCase extends Model {}

CollectionCase.init(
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
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    case_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    case_type: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: CASE_TYPES.CUSTOMER_LEVEL
    },
    case_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: CASE_STATUSES.OPEN
    },
    priority: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: PRIORITIES.MEDIUM
    },
    priority_score: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 50
    },
    priority_factors: {
      type: DataTypes.JSON,
      allowNull: true
    },
    outstanding_amount_snapshot: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0,
      get() {
        const val = this.getDataValue('outstanding_amount_snapshot');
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
    assigned_collector_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    assigned_collector_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    opened_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    next_follow_up_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    last_activity_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    closed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    closed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    closure_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'collection_cases',
    underscored: true,
    timestamps: true
  }
);
