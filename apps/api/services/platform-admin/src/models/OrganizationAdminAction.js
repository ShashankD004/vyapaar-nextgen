import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const OrganizationAdminAction = sequelize.define(
  'OrganizationAdminAction',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    actionType: { type: DataTypes.STRING(40), allowNull: false, field: 'action_type' },
    reason: { type: DataTypes.TEXT, allowNull: false },
    actorAdminId: { type: DataTypes.UUID, allowNull: false, field: 'actor_admin_id' },
    previousStatus: { type: DataTypes.STRING(40), allowNull: true, field: 'previous_status' },
    newStatus: { type: DataTypes.STRING(40), allowNull: true, field: 'new_status' },
    upstreamSynced: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'upstream_synced' }
  },
  { tableName: 'organization_admin_actions', timestamps: true, updatedAt: false, underscored: true }
);
