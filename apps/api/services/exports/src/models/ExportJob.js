import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ExportJob = sequelize.define(
  'ExportJob',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    requested_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    export_name: {
      type: DataTypes.STRING(180),
      allowNull: false
    },
    export_type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    source_service: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    format: {
      type: DataTypes.ENUM('csv', 'xlsx', 'pdf', 'json'),
      allowNull: false
    },
    filters: {
      type: DataTypes.JSON,
      allowNull: true
    },
    selected_columns: {
      type: DataTypes.JSON,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'),
      allowNull: false,
      defaultValue: 'QUEUED'
    },
    progress: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    total_records: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    processed_records: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    file_storage_key: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    file_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    file_size: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    checksum: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    idempotency_key: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    started_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    failure_code: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    failure_message: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    correlation_id: {
      type: DataTypes.STRING(128),
      allowNull: true
    }
  },
  {
    tableName: 'export_jobs',
    underscored: true,
    timestamps: true
  }
);
