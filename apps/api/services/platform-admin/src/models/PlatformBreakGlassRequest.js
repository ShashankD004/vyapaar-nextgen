import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformBreakGlassRequest = sequelize.define(
  'PlatformBreakGlassRequest',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    targetOrganizationId: { type: DataTypes.UUID, allowNull: false, field: 'target_organization_id' },
    requestedByAdminId: { type: DataTypes.UUID, allowNull: false, field: 'requested_by_admin_id' },
    approvedByAdminId: { type: DataTypes.UUID, allowNull: true, field: 'approved_by_admin_id' },
    revokedByAdminId: { type: DataTypes.UUID, allowNull: true, field: 'revoked_by_admin_id' },
    reason: { type: DataTypes.TEXT, allowNull: false },
    scope: { type: DataTypes.STRING(150), allowNull: false },
    status: {
      type: DataTypes.ENUM('PENDING', 'APPROVED', 'REVOKED', 'EXPIRED'),
      allowNull: false,
      defaultValue: 'PENDING'
    },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    approvedAt: { type: DataTypes.DATE, allowNull: true, field: 'approved_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' }
  },
  { tableName: 'platform_break_glass_requests', timestamps: true, underscored: true }
);
