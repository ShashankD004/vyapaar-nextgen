import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const WorkflowTask = sequelize.define(
  'WorkflowTask',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    instanceId: { type: DataTypes.UUID, allowNull: false, field: 'instance_id' },
    stepIndex: { type: DataTypes.INTEGER, allowNull: false, field: 'step_index' },
    stepKey: { type: DataTypes.STRING(100), allowNull: false, field: 'step_key' },
    stepName: { type: DataTypes.STRING(200), allowNull: false, field: 'step_name' },
    stepType: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'approval', field: 'step_type' },
    assignedRole: { type: DataTypes.STRING(80), allowNull: true, field: 'assigned_role' },
    assignedUserId: { type: DataTypes.UUID, allowNull: true, field: 'assigned_user_id' },
    requiredPermission: { type: DataTypes.STRING(120), allowNull: true, field: 'required_permission' },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected', 'changes_requested', 'escalated', 'skipped', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending'
    },
    dueAt: { type: DataTypes.DATE, allowNull: true, field: 'due_at' },
    escalatedAt: { type: DataTypes.DATE, allowNull: true, field: 'escalated_at' },
    escalateToRole: { type: DataTypes.STRING(80), allowNull: true, field: 'escalate_to_role' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
    completedBy: { type: DataTypes.UUID, allowNull: true, field: 'completed_by' }
  },
  {
    tableName: 'workflow_tasks',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['organization_id', 'status'] },
      { fields: ['organization_id', 'assigned_user_id', 'status'] },
      { fields: ['instance_id', 'step_index'] }
    ]
  }
);
