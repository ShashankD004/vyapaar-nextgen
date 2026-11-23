import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { RULE_TYPES } from '../constants/collections.constants.js';

export class CollectionRule extends Model {}

CollectionRule.init(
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
    rule_name: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    rule_type: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: RULE_TYPES.OVERDUE_DAYS_TASK
    },
    trigger_configuration: {
      type: DataTypes.JSON,
      allowNull: false
    },
    action_configuration: {
      type: DataTypes.JSON,
      allowNull: false
    },
    is_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'collection_rules',
    underscored: true,
    timestamps: true
  }
);
