import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const FileRecord = sequelize.define(
  'FileRecord',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    uploadedBy: { type: DataTypes.UUID, allowNull: false, field: 'uploaded_by' },
    ownerService: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'general', field: 'owner_service' },
    ownerResourceType: { type: DataTypes.STRING(80), allowNull: true, field: 'owner_resource_type' },
    ownerResourceId: { type: DataTypes.STRING(120), allowNull: true, field: 'owner_resource_id' },
    originalFileName: { type: DataTypes.STRING(255), allowNull: false, field: 'original_file_name' },
    storedFileName: { type: DataTypes.STRING(255), allowNull: false, field: 'stored_file_name' },
    storageProvider: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'local', field: 'storage_provider' },
    storageKey: { type: DataTypes.STRING(500), allowNull: false, unique: true, field: 'storage_key' },
    mimeType: { type: DataTypes.STRING(120), allowNull: false, field: 'mime_type' },
    fileExtension: { type: DataTypes.STRING(20), allowNull: false, field: 'file_extension' },
    fileSize: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0, field: 'file_size' },
    checksumAlgorithm: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'sha256', field: 'checksum_algorithm' },
    checksum: { type: DataTypes.STRING(128), allowNull: true },
    lastVerifiedAt: { type: DataTypes.DATE, allowNull: true, field: 'last_verified_at' },
    lastVerificationResult: { type: DataTypes.STRING(32), allowNull: true, field: 'last_verification_result' },
    status: {
      type: DataTypes.ENUM(
        'PENDING_UPLOAD',
        'UPLOADED',
        'VALIDATING',
        'AVAILABLE',
        'REJECTED',
        'QUARANTINED',
        'ARCHIVED',
        'EXPIRED',
        'DELETED'
      ),
      allowNull: false,
      defaultValue: 'PENDING_UPLOAD'
    },
    validationStatus: {
      type: DataTypes.STRING(60),
      allowNull: false,
      defaultValue: 'pending',
      field: 'validation_status'
    },
    scanStatus: {
      type: DataTypes.STRING(60),
      allowNull: false,
      defaultValue: 'scan_unavailable',
      field: 'scan_status'
    },
    scanCheckedAt: { type: DataTypes.DATE, allowNull: true, field: 'scan_checked_at' },
    rejectionReason: { type: DataTypes.TEXT, allowNull: true, field: 'rejection_reason' },
    classification: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'internal' },
    visibility: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'organization' },
    retentionPolicy: { type: DataTypes.STRING(60), allowNull: false, defaultValue: 'standard', field: 'retention_policy' },
    legalHold: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'legal_hold' },
    currentVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, field: 'current_version' },
    expiresAt: { type: DataTypes.DATE, allowNull: true, field: 'expires_at' },
    deletedAt: { type: DataTypes.DATE, allowNull: true, field: 'deleted_at' }
  },
  {
    tableName: 'file_records',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['organization_id', 'status'] },
      { fields: ['organization_id', 'owner_service', 'owner_resource_id'] }
    ]
  }
);
