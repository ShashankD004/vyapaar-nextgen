import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const FileShare = sequelize.define(
  'FileShare',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    fileId: { type: DataTypes.UUID, allowNull: false, field: 'file_id' },
    createdBy: { type: DataTypes.UUID, allowNull: false, field: 'created_by' },
    recipientUserId: { type: DataTypes.UUID, allowNull: true, field: 'recipient_user_id' },
    shareTokenHash: { type: DataTypes.STRING(128), allowNull: false, unique: true, field: 'share_token_hash' },
    maxDownloads: { type: DataTypes.INTEGER, allowNull: true, field: 'max_downloads' },
    downloadCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'download_count' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' }
  },
  {
    tableName: 'file_shares',
    timestamps: true,
    underscored: true
  }
);
