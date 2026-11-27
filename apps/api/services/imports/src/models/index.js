import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ImportJob = sequelize.define(
  'ImportJob',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    createdBy: { type: DataTypes.UUID, allowNull: false, field: 'created_by' },
    importType: { type: DataTypes.ENUM('customers', 'products', 'invoices'), allowNull: false, field: 'import_type' },
    fileName: { type: DataTypes.STRING(255), allowNull: false, field: 'file_name' },
    mimeType: { type: DataTypes.STRING(120), allowNull: false, field: 'mime_type' },
    status: {
      type: DataTypes.ENUM(
        'UPLOADED',
        'VALIDATING',
        'VALIDATION_FAILED',
        'READY',
        'PROCESSING',
        'COMPLETED',
        'COMPLETED_WITH_ERRORS',
        'FAILED',
        'CANCELLED'
      ),
      allowNull: false,
      defaultValue: 'UPLOADED'
    },
    columnMapping: { type: DataTypes.JSON, allowNull: false, defaultValue: {}, field: 'column_mapping' },
    totalRows: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'total_rows' },
    validRows: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'valid_rows' },
    invalidRows: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'invalid_rows' },
    importedRows: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'imported_rows' }
  },
  { tableName: 'import_jobs', timestamps: true, underscored: true }
);

export const ImportRow = sequelize.define(
  'ImportRow',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    jobId: { type: DataTypes.UUID, allowNull: false, field: 'job_id' },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    rowNumber: { type: DataTypes.INTEGER, allowNull: false, field: 'row_number' },
    rawPayload: { type: DataTypes.JSON, allowNull: false, field: 'raw_payload' },
    mappedPayload: { type: DataTypes.JSON, allowNull: false, field: 'mapped_payload' },
    status: { type: DataTypes.ENUM('PENDING', 'VALID', 'INVALID', 'IMPORTED', 'SKIPPED_DUPLICATE', 'FAILED'), allowNull: false, defaultValue: 'PENDING' },
    errorMessage: { type: DataTypes.TEXT, allowNull: true, field: 'error_message' },
    idempotencyKey: { type: DataTypes.STRING(128), allowNull: false, field: 'idempotency_key' }
  },
  { tableName: 'import_rows', timestamps: true, underscored: true }
);

ImportJob.hasMany(ImportRow, { foreignKey: 'jobId', as: 'rows' });
ImportRow.belongsTo(ImportJob, { foreignKey: 'jobId', as: 'job' });

export { sequelize };
