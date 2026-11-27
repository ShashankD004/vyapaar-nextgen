import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const FileVersion = sequelize.define(
  'FileVersion',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    fileId: { type: DataTypes.UUID, allowNull: false, field: 'file_id' },
    versionNumber: { type: DataTypes.INTEGER, allowNull: false, field: 'version_number' },
    storageKey: { type: DataTypes.STRING(500), allowNull: false, field: 'storage_key' },
    fileSize: { type: DataTypes.BIGINT, allowNull: false, field: 'file_size' },
    checksum: { type: DataTypes.STRING(128), allowNull: false },
    uploadedBy: { type: DataTypes.UUID, allowNull: false, field: 'uploaded_by' }
  },
  {
    tableName: 'file_versions',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [{ unique: true, fields: ['file_id', 'version_number'] }]
  }
);
