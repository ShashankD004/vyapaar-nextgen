import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ReportDefinition = sequelize.define(
  'ReportDefinition',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    organization_id: { type: DataTypes.UUID, allowNull: true }, // NULL for system reports
    report_code: { type: DataTypes.STRING(80), allowNull: false },
    name: { type: DataTypes.STRING(180), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    category: { type: DataTypes.STRING(50), allowNull: false },
    source_services: { type: DataTypes.JSON, allowNull: false },
    supported_formats: { type: DataTypes.JSON, allowNull: false },
    supported_filters: { type: DataTypes.JSON, allowNull: false },
    allowed_columns: { type: DataTypes.JSON, allowNull: false },
    required_permissions: { type: DataTypes.JSON, allowNull: false },
    default_sort: { type: DataTypes.STRING(64), allowNull: true },
    is_system_report: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    schema_version: { type: DataTypes.STRING(20), allowNull: false, defaultValue: '1.0.0' }
  },
  { tableName: 'report_definitions', underscored: true, timestamps: true }
);
