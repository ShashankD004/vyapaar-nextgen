import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformSecurityIncident = sequelize.define(
  'PlatformSecurityIncident',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING(250), allowNull: false },
    signalType: { type: DataTypes.STRING(80), allowNull: false, field: 'signal_type' },
    severity: { type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'), allowNull: false, defaultValue: 'MEDIUM' },
    status: { type: DataTypes.ENUM('SIGNAL_DETECTED', 'INVESTIGATING', 'CONFIRMED', 'MITIGATED', 'CLOSED'), allowNull: false, defaultValue: 'SIGNAL_DETECTED' },
    organizationId: { type: DataTypes.UUID, allowNull: true, field: 'organization_id' },
    assignedAdminId: { type: DataTypes.UUID, allowNull: true, field: 'assigned_admin_id' },
    investigationNotes: { type: DataTypes.TEXT, allowNull: true, field: 'investigation_notes' },
    evidenceRefs: { type: DataTypes.JSON, allowNull: false, defaultValue: [], field: 'evidence_refs' },
    createdByAdminId: { type: DataTypes.UUID, allowNull: true, field: 'created_by_admin_id' }
  },
  { tableName: 'platform_security_incidents', timestamps: true, underscored: true }
);
