import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ReportSchedule = sequelize.define(
  'ReportSchedule',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    organization_id: { type: DataTypes.UUID, allowNull: false },
    report_definition_id: { type: DataTypes.UUID, allowNull: false },
    report_code: { type: DataTypes.STRING(80), allowNull: false },
    name: { type: DataTypes.STRING(180), allowNull: false },
    frequency: { type: DataTypes.ENUM('daily', 'weekly', 'monthly'), allowNull: false },
    run_time: { type: DataTypes.STRING(10), allowNull: false, defaultValue: '09:00' }, // HH:mm in org timezone
    day_of_week: { type: DataTypes.INTEGER, allowNull: true }, // 0-6
    day_of_month: { type: DataTypes.INTEGER, allowNull: true }, // 1-28
    timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'Asia/Kolkata' },
    format: { type: DataTypes.ENUM('json', 'csv', 'xlsx', 'pdf'), allowNull: false, defaultValue: 'pdf' },
    filters: { type: DataTypes.JSON, allowNull: true },
    recipient_user_ids: { type: DataTypes.JSON, allowNull: false },
    is_enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    next_run_at: { type: DataTypes.DATE, allowNull: false },
    last_run_at: { type: DataTypes.DATE, allowNull: true },
    last_run_status: { type: DataTypes.STRING(32), allowNull: true },
    created_by: { type: DataTypes.UUID, allowNull: false }
  },
  { tableName: 'report_schedules', underscored: true, timestamps: true }
);
