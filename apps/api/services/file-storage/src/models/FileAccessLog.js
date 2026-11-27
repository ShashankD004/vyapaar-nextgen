import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const FileAccessLog = sequelize.define(
  'FileAccessLog',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    fileId: { type: DataTypes.UUID, allowNull: false, field: 'file_id' },
    actorUserId: { type: DataTypes.UUID, allowNull: false, field: 'actor_user_id' },
    action: { type: DataTypes.STRING(60), allowNull: false },
    outcome: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'SUCCESS' },
    details: { type: DataTypes.JSON, allowNull: false, defaultValue: {} }
  },
  {
    tableName: 'file_access_logs',
    timestamps: true,
    updatedAt: false,
    underscored: true
  }
);
