import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ReportExecution = sequelize.define(
  'ReportExecution',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    organization_id: { type: DataTypes.UUID, allowNull: false },
    report_definition_id: { type: DataTypes.UUID, allowNull: false },
    report_code: { type: DataTypes.STRING(80), allowNull: false },
    requested_by: { type: DataTypes.UUID, allowNull: false },
    schedule_id: { type: DataTypes.UUID, allowNull: true },
    filters: { type: DataTypes.JSON, allowNull: true },
    selected_columns: { type: DataTypes.JSON, allowNull: false },
    format: { type: DataTypes.ENUM('json', 'csv', 'xlsx', 'pdf'), allowNull: false, defaultValue: 'json' },
    execution_mode: { type: DataTypes.ENUM('live', 'snapshot', 'scheduled'), allowNull: false, defaultValue: 'live' },
    timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'Asia/Kolkata' },
    status: {
      type: DataTypes.ENUM('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'),
      allowNull: false,
      defaultValue: 'QUEUED'
    },
    started_at: { type: DataTypes.DATE, allowNull: true },
    completed_at: { type: DataTypes.DATE, allowNull: true },
    record_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    summary_metrics: { type: DataTypes.JSON, allowNull: true },
    result_rows: { type: DataTypes.JSON, allowNull: true },
    source_data_as_of: { type: DataTypes.DATE, allowNull: true },
    file_reference: { type: DataTypes.STRING(255), allowNull: true },
    export_job_id: { type: DataTypes.UUID, allowNull: true },
    failure_code: { type: DataTypes.STRING(64), allowNull: true },
    failure_message: { type: DataTypes.TEXT, allowNull: true },
    correlation_id: { type: DataTypes.STRING(128), allowNull: true }
  },
  { tableName: 'report_executions', underscored: true, timestamps: true }
);
