import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformSupportNote = sequelize.define(
  'PlatformSupportNote',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    caseId: { type: DataTypes.UUID, allowNull: false, field: 'case_id' },
    authorAdminId: { type: DataTypes.UUID, allowNull: false, field: 'author_admin_id' },
    note: { type: DataTypes.TEXT, allowNull: false }
  },
  { tableName: 'platform_support_notes', timestamps: true, updatedAt: false, underscored: true }
);
