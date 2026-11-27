import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const WorkflowInstance = sequelize.define(
  'WorkflowInstance',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    definitionId: { type: DataTypes.UUID, allowNull: false, field: 'definition_id' },
    definitionCode: { type: DataTypes.STRING(100), allowNull: false, field: 'definition_code' },
    definitionVersion: { type: DataTypes.INTEGER, allowNull: false, field: 'definition_version' },
    definitionSnapshot: { type: DataTypes.JSON, allowNull: false, defaultValue: {}, field: 'definition_snapshot' },
    entityType: { type: DataTypes.STRING(80), allowNull: false, field: 'entity_type' },
    entityId: { type: DataTypes.STRING(120), allowNull: false, field: 'entity_id' },
    triggerEvent: { type: DataTypes.STRING(120), allowNull: true, field: 'trigger_event' },
    status: {
      type: DataTypes.ENUM('running', 'completed', 'rejected', 'changes_requested', 'cancelled', 'failed'),
      allowNull: false,
      defaultValue: 'running'
    },
    currentStepIndex: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'current_step_index' },
    contextPayload: { type: DataTypes.JSON, allowNull: false, defaultValue: {}, field: 'context_payload' },
    initiatedBy: { type: DataTypes.UUID, allowNull: true, field: 'initiated_by' },
    errorMessage: { type: DataTypes.TEXT, allowNull: true, field: 'error_message' },
    startedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'started_at' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' }
  },
  {
    tableName: 'workflow_instances',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['organization_id', 'status'] },
      { fields: ['organization_id', 'entity_type', 'entity_id'] }
    ]
  }
);
