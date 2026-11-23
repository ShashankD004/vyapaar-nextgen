'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. communication_templates
    await queryInterface.createTable('communication_templates', {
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
      template_name: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      template_code: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      channel: {
        type: Sequelize.STRING(32),
        allowNull: false
      },
      purpose: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      subject_template: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      body_template: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      language: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'en'
      },
      template_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'active'
      },
      provider_template_id: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      required_variables: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: []
      },
      version: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      created_by: {
        type: Sequelize.UUID,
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

    await queryInterface.addIndex('communication_templates', ['organization_id', 'template_code', 'language', 'version'], {
      unique: true,
      name: 'idx_templates_org_code_lang_ver'
    });

    // 2. communication_requests
    await queryInterface.createTable('communication_requests', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      communication_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      recipient_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      recipient_address: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      channel: {
        type: Sequelize.STRING(32),
        allowNull: false
      },
      communication_type: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      communication_category: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'transactional'
      },
      template_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      template_version: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      language: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'en'
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      rendered_content: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      content_reference: {
        type: Sequelize.JSON,
        allowNull: true
      },
      communication_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'pending'
      },
      provider_name: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      provider_message_id: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      scheduled_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      submitted_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      delivered_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      failed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      failure_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      retry_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      max_retries: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 3
      },
      next_retry_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      correlation_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      idempotency_key: {
        type: Sequelize.STRING(255),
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

    await queryInterface.addIndex('communication_requests', ['organization_id', 'communication_reference'], {
      unique: true,
      name: 'idx_comm_req_org_reference'
    });
    await queryInterface.addIndex('communication_requests', ['organization_id', 'customer_id'], {
      name: 'idx_comm_req_org_customer'
    });
    await queryInterface.addIndex('communication_requests', ['organization_id', 'communication_status'], {
      name: 'idx_comm_req_org_status'
    });

    // 3. communication_delivery_attempts
    await queryInterface.createTable('communication_delivery_attempts', {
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
      communication_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      provider_name: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      provider_message_id: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      attempt_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      attempt_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'pending'
      },
      attempted_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      delivered_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      failure_code: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      failure_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      provider_response: {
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

    await queryInterface.addIndex('communication_delivery_attempts', ['communication_id', 'attempt_number'], {
      name: 'idx_comm_attempts_comm_number'
    });

    // 4. customer_communication_preferences
    await queryInterface.createTable('customer_communication_preferences', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      channel: {
        type: Sequelize.STRING(32),
        allowNull: false
      },
      communication_category: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'transactional'
      },
      preference_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'opted_in'
      },
      consent_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'granted'
      },
      consent_source: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      consent_reference: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      consent_recorded_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      consent_revoked_at: {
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

    await queryInterface.addIndex('customer_communication_preferences', ['organization_id', 'customer_id', 'channel', 'communication_category'], {
      unique: true,
      name: 'idx_customer_prefs_org_cust_chan_cat'
    });

    // 5. communication_activities
    await queryInterface.createTable('communication_activities', {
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
      communication_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      activity_type: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      actor_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },
      correlation_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('communication_activities', ['organization_id', 'communication_id'], {
      name: 'idx_comm_act_org_comm'
    });

    // 6. communication_sequences
    await queryInterface.createTable('communication_sequences', {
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
      sequence_type: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'COMMUNICATION'
      },
      period_prefix: {
        type: Sequelize.STRING(32),
        allowNull: false
      },
      current_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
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

    await queryInterface.addIndex('communication_sequences', ['organization_id', 'sequence_type', 'period_prefix'], {
      unique: true,
      name: 'idx_comm_seq_unique'
    });

    // 7. outbox_events
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      published: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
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

    // 8. processed_events
    await queryInterface.createTable('processed_events', {
      event_id: {
        type: Sequelize.STRING(128),
        primaryKey: true,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      processed_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('communication_sequences');
    await queryInterface.dropTable('communication_activities');
    await queryInterface.dropTable('customer_communication_preferences');
    await queryInterface.dropTable('communication_delivery_attempts');
    await queryInterface.dropTable('communication_requests');
    await queryInterface.dropTable('communication_templates');
  }
};
