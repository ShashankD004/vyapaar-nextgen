import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { PRIORITIES, TASK_STATUSES, TASK_TYPES } from '../constants/collections.constants.js';

export class CollectionTask extends Model {}

CollectionTask.init(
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
    task_type: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: TASK_TYPES.CUSTOMER_FOLLOW_UP
    },
    task_title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    priority: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: PRIORITIES.MEDIUM
    },
    task_status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: TASK_STATUSES.PENDING
    },
    due_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    completed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    source_rule_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    idempotency_key: {
      type: DataTypes.STRING(128),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'collection_tasks',
    underscored: true,
    timestamps: true
  }
);
