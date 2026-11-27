import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const UploadSession = sequelize.define(
  'UploadSession',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    fileId: { type: DataTypes.UUID, allowNull: false, field: 'file_id' },
    uploadedBy: { type: DataTypes.UUID, allowNull: false, field: 'uploaded_by' },
    reservedBytes: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0, field: 'reserved_bytes' },
    status: {
      type: DataTypes.ENUM('PENDING', 'COMPLETED', 'EXPIRED', 'ABORTED'),
      allowNull: false,
      defaultValue: 'PENDING'
    },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' }
  },
  {
    tableName: 'upload_sessions',
    timestamps: true,
    underscored: true
  }
);
