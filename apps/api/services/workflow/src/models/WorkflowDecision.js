import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const WorkflowDecision = sequelize.define(
  'WorkflowDecision',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    instanceId: { type: DataTypes.UUID, allowNull: false, field: 'instance_id' },
    taskId: { type: DataTypes.UUID, allowNull: false, field: 'task_id' },
    actorUserId: { type: DataTypes.UUID, allowNull: false, field: 'actor_user_id' },
    decision: {
      type: DataTypes.ENUM('approve', 'reject', 'request_changes', 'reassign', 'admin_override'),
      allowNull: false
    },
    comment: { type: DataTypes.TEXT, allowNull: true },
    metadata: { type: DataTypes.JSON, allowNull: false, defaultValue: {} }
  },
  {
    tableName: 'workflow_decisions',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [{ fields: ['organization_id', 'instance_id'] }]
  }
);
