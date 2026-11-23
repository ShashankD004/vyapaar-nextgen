'use strict';

/**
 * Migration: Create Audit Service Tables
 * - audit_events (append-only immutable ledger with SHA-256 hash chaining)
 * - audit_integrity_checkpoints (cryptographic verification checkpoints)
 * - outbox_events (CloudEvents transactional outbox)
 * - processed_events (AMQP consumer deduplication)
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. audit_events
    await queryInterface.createTable('audit_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      sequence_number: {
        type: Sequelize.BIGINT,
        allowNull: false,
        defaultValue: 1
      },
      actor_id: {
        type: Sequelize.STRING,
        allowNull: false
      },
      actor_type: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'user'
      },
      actor_display_name: {
        type: Sequelize.STRING,
        allowNull: true
      },
      action: {
        type: Sequelize.STRING,
        allowNull: false
      },
      category: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'general'
      },
      resource_type: {
        type: Sequelize.STRING,
        allowNull: false
      },
      resource_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      service_name: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'audit-service'
      },
      outcome: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'SUCCESS'
      },
      occurred_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      recorded_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      correlation_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      trace_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      request_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      source_ip: {
        type: Sequelize.STRING,
        allowNull: true
      },
      user_agent: {
        type: Sequelize.STRING,
        allowNull: true
      },
      reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },
      before_snapshot: {
        type: Sequelize.JSON,
        allowNull: true
      },
      after_snapshot: {
        type: Sequelize.JSON,
        allowNull: true
      },
      schema_version: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      source_event_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      integrity_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      previous_integrity_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Indexes for audit_events
    await queryInterface.addIndex('audit_events', ['organization_id', 'occurred_at'], {
      name: 'idx_audit_events_org_occurred'
    });
    await queryInterface.addIndex('audit_events', ['organization_id', 'sequence_number'], {
      name: 'idx_audit_events_org_seq',
      unique: true
    });
    await queryInterface.addIndex('audit_events', ['organization_id', 'action'], {
      name: 'idx_audit_events_org_action'
    });
    await queryInterface.addIndex('audit_events', ['organization_id', 'category'], {
      name: 'idx_audit_events_org_category'
    });
    await queryInterface.addIndex('audit_events', ['organization_id', 'resource_type', 'resource_id'], {
      name: 'idx_audit_events_org_resource'
    });
    await queryInterface.addIndex('audit_events', ['correlation_id'], {
      name: 'idx_audit_events_correlation'
    });

    // 2. audit_integrity_checkpoints
    await queryInterface.createTable('audit_integrity_checkpoints', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      checkpoint_sequence: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      stream_scope: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'tenant'
      },
      head_event_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      head_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      event_count: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      verified_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'VALID'
      },
      details: {
        type: Sequelize.JSON,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('audit_integrity_checkpoints', ['organization_id', 'checkpoint_sequence'], {
      name: 'idx_audit_checkpoints_org_seq'
    });

    // 3. outbox_events
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING,
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.STRING,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING,
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      status: {
        type: Sequelize.STRING,
        defaultValue: 'PENDING',
        allowNull: false
      },
      retry_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 4. processed_events
    await queryInterface.createTable('processed_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_id: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      handler_name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      processed_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('audit_integrity_checkpoints');
    await queryInterface.dropTable('audit_events');
  }
};
