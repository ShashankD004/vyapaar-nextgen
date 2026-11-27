import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const WorkflowDefinition = sequelize.define(
  'WorkflowDefinition',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    code: { type: DataTypes.STRING(100), allowNull: false },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    domain: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'general' },
    version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    isSystemWorkflow: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_system_workflow' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    triggerEvent: { type: DataTypes.STRING(120), allowNull: true, field: 'trigger_event' },
    allowSelfApproval: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'allow_self_approval' },
    steps: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    conditionSchema: { type: DataTypes.JSON, allowNull: false, defaultValue: {}, field: 'condition_schema' },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' }
  },
  {
    tableName: 'workflow_definitions',
    timestamps: true,
    underscored: true,
    indexes: [
      { unique: true, fields: ['organization_id', 'code', 'version'] },
      { fields: ['organization_id', 'is_active'] }
    ]
  }
);
