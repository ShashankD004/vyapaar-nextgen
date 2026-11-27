import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const WorkflowHistory = sequelize.define(
  'WorkflowHistory',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    instanceId: { type: DataTypes.UUID, allowNull: false, field: 'instance_id' },
    eventType: { type: DataTypes.STRING(100), allowNull: false, field: 'event_type' },
    actorUserId: { type: DataTypes.UUID, allowNull: true, field: 'actor_user_id' },
    summary: { type: DataTypes.STRING(500), allowNull: false },
    details: { type: DataTypes.JSON, allowNull: false, defaultValue: {} }
  },
  {
    tableName: 'workflow_history',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [{ fields: ['organization_id', 'instance_id'] }]
  }
);
