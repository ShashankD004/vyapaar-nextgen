import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformSupportCase = sequelize.define(
  'PlatformSupportCase',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    caseNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true, field: 'case_number' },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    category: {
      type: DataTypes.ENUM(
        'ACCOUNT_ACCESS',
        'ORGANIZATION_SETUP',
        'SUBSCRIPTION',
        'PAYMENT_ISSUE',
        'FILE_UPLOAD',
        'RECONCILIATION',
        'PLATFORM_OUTAGE',
        'SECURITY',
        'GENERAL_SUPPORT'
      ),
      allowNull: false,
      defaultValue: 'GENERAL_SUPPORT'
    },
    priority: { type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'), allowNull: false, defaultValue: 'MEDIUM' },
    status: {
      type: DataTypes.ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'ESCALATED', 'RESOLVED', 'CLOSED'),
      allowNull: false,
      defaultValue: 'OPEN'
    },
    subject: { type: DataTypes.STRING(250), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    createdByAdminId: { type: DataTypes.UUID, allowNull: false, field: 'created_by_admin_id' },
    assignedAdminId: { type: DataTypes.UUID, allowNull: true, field: 'assigned_admin_id' },
    escalatedAt: { type: DataTypes.DATE, allowNull: true, field: 'escalated_at' },
    resolvedAt: { type: DataTypes.DATE, allowNull: true, field: 'resolved_at' }
  },
  { tableName: 'platform_support_cases', timestamps: true, underscored: true }
);
