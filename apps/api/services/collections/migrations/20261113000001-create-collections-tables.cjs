'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. collection_cases
    await queryInterface.createTable('collection_cases', {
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
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      case_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      case_type: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'customer_level'
      },
      case_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'open'
      },
      priority: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'medium'
      },
      priority_score: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 50
      },
      priority_factors: {
        type: Sequelize.JSON,
        allowNull: true
      },
      outstanding_amount_snapshot: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      assigned_collector_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      assigned_collector_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      opened_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      next_follow_up_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      last_activity_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      closed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      closed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      closure_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_cases', ['organization_id', 'case_reference'], {
      unique: true,
      name: 'idx_collection_cases_org_ref'
    });
    await queryInterface.addIndex('collection_cases', ['organization_id', 'customer_id'], {
      name: 'idx_collection_cases_customer'
    });
    await queryInterface.addIndex('collection_cases', ['organization_id', 'case_status'], {
      name: 'idx_collection_cases_status'
    });
    await queryInterface.addIndex('collection_cases', ['organization_id', 'priority'], {
      name: 'idx_collection_cases_priority'
    });

    // 2. collection_tasks
    await queryInterface.createTable('collection_tasks', {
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
      collection_case_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'collection_cases',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      assigned_to: {
        type: Sequelize.UUID,
        allowNull: true
      },
      assigned_to_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      task_type: {
        type: Sequelize.STRING(64),
        allowNull: false,
        defaultValue: 'customer_follow_up'
      },
      task_title: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      priority: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'medium'
      },
      task_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'pending'
      },
      due_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      completed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      source_rule_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      idempotency_key: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_tasks', ['organization_id', 'collection_case_id'], {
      name: 'idx_collection_tasks_case'
    });
    await queryInterface.addIndex('collection_tasks', ['organization_id', 'task_status'], {
      name: 'idx_collection_tasks_status'
    });
    await queryInterface.addIndex('collection_tasks', ['organization_id', 'assigned_to'], {
      name: 'idx_collection_tasks_assigned'
    });
    await queryInterface.addIndex('collection_tasks', ['organization_id', 'idempotency_key'], {
      unique: true,
      name: 'idx_collection_tasks_idempotency'
    });

    // 3. collection_activities
    await queryInterface.createTable('collection_activities', {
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
      collection_case_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'collection_cases',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      activity_type: {
        type: Sequelize.STRING(64),
        allowNull: false,
        defaultValue: 'internal_note'
      },
      channel: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'system'
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      outcome: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      performed_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      performed_by_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      activity_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_activities', ['organization_id', 'collection_case_id'], {
      name: 'idx_collection_activities_case'
    });

    // 4. collection_promises
    await queryInterface.createTable('collection_promises', {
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
      collection_case_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'collection_cases',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      promised_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      fulfilled_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      promised_payment_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      promise_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'pending'
      },
      promise_source: {
        type: Sequelize.STRING(64),
        allowNull: false,
        defaultValue: 'phone_call'
      },
      received_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      evaluated_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_promises', ['organization_id', 'collection_case_id'], {
      name: 'idx_collection_promises_case'
    });
    await queryInterface.addIndex('collection_promises', ['organization_id', 'promise_status'], {
      name: 'idx_collection_promises_status'
    });
    await queryInterface.addIndex('collection_promises', ['organization_id', 'invoice_id'], {
      name: 'idx_collection_promises_invoice'
    });

    // 5. collection_disputes
    await queryInterface.createTable('collection_disputes', {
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
      collection_case_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'collection_cases',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      dispute_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      dispute_type: {
        type: Sequelize.STRING(64),
        allowNull: false,
        defaultValue: 'incorrect_amount'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      dispute_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      dispute_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'open'
      },
      resolution_notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      resolution_outcome: {
        type: Sequelize.STRING(32),
        allowNull: true
      },
      assigned_to: {
        type: Sequelize.UUID,
        allowNull: true
      },
      assigned_to_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      opened_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      resolved_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      resolved_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_disputes', ['organization_id', 'dispute_reference'], {
      unique: true,
      name: 'idx_collection_disputes_ref'
    });
    await queryInterface.addIndex('collection_disputes', ['organization_id', 'dispute_status'], {
      name: 'idx_collection_disputes_status'
    });

    // 6. collection_rules
    await queryInterface.createTable('collection_rules', {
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
      rule_name: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      rule_type: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      trigger_configuration: {
        type: Sequelize.JSON,
        allowNull: false
      },
      action_configuration: {
        type: Sequelize.JSON,
        allowNull: false
      },
      is_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_rules', ['organization_id', 'rule_type'], {
      name: 'idx_collection_rules_type'
    });

    // 7. collection_rule_executions
    await queryInterface.createTable('collection_rule_executions', {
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
      rule_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'collection_rules',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      execution_trigger: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'success'
      },
      cases_evaluated: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      actions_taken: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      details: {
        type: Sequelize.JSON,
        allowNull: true
      },
      executed_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // 8. collection_case_history
    await queryInterface.createTable('collection_case_history', {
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
      collection_case_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'collection_cases',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      action: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      previous_state: {
        type: Sequelize.JSON,
        allowNull: true
      },
      new_state: {
        type: Sequelize.JSON,
        allowNull: false
      },
      reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      performed_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      performed_by_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('collection_case_history', ['organization_id', 'collection_case_id'], {
      name: 'idx_collection_history_case'
    });

    // 9. collection_sequences
    await queryInterface.createTable('collection_sequences', {
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true
      },
      sequence_type: {
        type: Sequelize.STRING(32),
        allowNull: false,
        primaryKey: true
      },
      period_prefix: {
        type: Sequelize.STRING(16),
        allowNull: false,
        primaryKey: true
      },
      current_number: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // 10. outbox_events
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      topic: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      routing_key: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'pending'
      },
      attempts: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      last_error: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addIndex('outbox_events', ['status', 'created_at'], {
      name: 'idx_collections_outbox_status'
    });

    // 11. processed_events
    await queryInterface.createTable('processed_events', {
      event_id: {
        type: Sequelize.STRING(128),
        primaryKey: true,
        allowNull: false
      },
      consumer_name: {
        type: Sequelize.STRING(64),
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
    await queryInterface.dropTable('collection_sequences');
    await queryInterface.dropTable('collection_case_history');
    await queryInterface.dropTable('collection_rule_executions');
    await queryInterface.dropTable('collection_rules');
    await queryInterface.dropTable('collection_disputes');
    await queryInterface.dropTable('collection_promises');
    await queryInterface.dropTable('collection_activities');
    await queryInterface.dropTable('collection_tasks');
    await queryInterface.dropTable('collection_cases');
  }
};
