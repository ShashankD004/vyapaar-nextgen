import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CollectionRuleExecution extends Model {}

CollectionRuleExecution.init(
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
    rule_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    execution_trigger: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'success'
    },
    cases_evaluated: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    actions_taken: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true
    },
    executed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize,
    tableName: 'collection_rule_executions',
    underscored: true,
    timestamps: false
  }
);
