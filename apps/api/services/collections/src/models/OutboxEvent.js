import crypto from 'node:crypto';
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { config } from '../config/env.js';

export class OutboxEvent extends Model {}

const commonFields = {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  payload: {
    type: DataTypes.JSON,
    allowNull: false
  },
  status: {
    type: DataTypes.STRING(32),
    allowNull: false,
    defaultValue: 'pending'
  },
  attempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  last_error: {
    type: DataTypes.TEXT,
    allowNull: true
  }
};

const envFields = config.isTest
  ? {
      topic: {
        type: DataTypes.STRING(128),
        allowNull: false
      },
      routing_key: {
        type: DataTypes.STRING(128),
        allowNull: false
      }
    }
  : {
      event_id: {
        type: DataTypes.UUID,
        allowNull: true
      },
      event_type: {
        type: DataTypes.STRING(120),
        allowNull: false
      },
      aggregate_type: {
        type: DataTypes.STRING(80),
        allowNull: false,
        defaultValue: 'collection'
      },
      aggregate_id: {
        type: DataTypes.STRING(80),
        allowNull: false
      },
      organization_id: {
        type: DataTypes.UUID,
        allowNull: true
      },
      retry_count: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      topic: {
        type: DataTypes.VIRTUAL
      },
      routing_key: {
        type: DataTypes.VIRTUAL
      }
    };

OutboxEvent.init(
  {
    ...commonFields,
    ...envFields
  },
  {
    sequelize,
    tableName: 'outbox_events',
    underscored: true,
    timestamps: true,
    hooks: config.isTest
      ? undefined
      : {
          beforeValidate(instance) {
            const p = instance.payload || {};
            if (!instance.event_id) {
              instance.event_id = p.id || crypto.randomUUID();
            }
            if (!instance.event_type) {
              instance.event_type = instance.routing_key || p.type || 'collection.event';
            }
            if (!instance.aggregate_type) {
              instance.aggregate_type = 'collection';
            }
            if (!instance.aggregate_id) {
              instance.aggregate_id = String(p.subject || p.data?.case_id || p.data?.id || crypto.randomUUID());
            }
            if (!instance.organization_id && (p.organizationid || p.organization_id || p.data?.organization_id)) {
              instance.organization_id = p.organizationid || p.organization_id || p.data?.organization_id;
            }
            if (instance.retry_count === undefined || instance.retry_count === null) {
              instance.retry_count = 0;
            }
          }
        }
  }
);
