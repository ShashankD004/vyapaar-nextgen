import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const AuditEvent = sequelize.define(
  'AuditEvent',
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
    sequence_number: {
      type: DataTypes.BIGINT,
      allowNull: false,
      defaultValue: 1
    },
    actor_id: {
      type: DataTypes.STRING,
      allowNull: false
    },
    actor_type: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'user'
    },
    actor_display_name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    action: {
      type: DataTypes.STRING,
      allowNull: false
    },
    category: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'general'
    },
    resource_type: {
      type: DataTypes.STRING,
      allowNull: false
    },
    resource_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    service_name: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'audit-service'
    },
    outcome: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'SUCCESS'
    },
    occurred_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    recorded_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    correlation_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    trace_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    request_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    source_ip: {
      type: DataTypes.STRING,
      allowNull: true
    },
    user_agent: {
      type: DataTypes.STRING,
      allowNull: true
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    before_snapshot: {
      type: DataTypes.JSON,
      allowNull: true
    },
    after_snapshot: {
      type: DataTypes.JSON,
      allowNull: true
    },
    schema_version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    source_event_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    integrity_hash: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    previous_integrity_hash: {
      type: DataTypes.STRING(64),
      allowNull: false
    }
  },
  {
    tableName: 'audit_events',
    underscored: true,
    timestamps: true,
    hooks: {
      beforeUpdate: () => {
        throw new Error('IMMUTABILITY_VIOLATION: Audit events are strictly immutable and cannot be updated');
      },
      beforeDestroy: () => {
        throw new Error('IMMUTABILITY_VIOLATION: Audit events are strictly immutable and cannot be deleted');
      }
    }
  }
);
