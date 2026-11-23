import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const AuditIntegrityCheckpoint = sequelize.define(
  'AuditIntegrityCheckpoint',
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
    checkpoint_sequence: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    stream_scope: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'tenant'
    },
    head_event_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    head_hash: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    event_count: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    verified_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'VALID'
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true
    }
  },
  {
    tableName: 'audit_integrity_checkpoints',
    underscored: true,
    timestamps: true
  }
);
