'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. payments table
    await queryInterface.createTable('payments', {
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
      customer_name_snapshot: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      payment_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      external_reference: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      bank_reference: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      payment_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      allocated_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.00
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      payment_method: {
        type: Sequelize.STRING(32),
        allowNull: false
      },
      payment_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'unallocated'
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      idempotency_key: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      updated_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('payments', ['organization_id', 'payment_reference'], {
      unique: true,
      name: 'idx_payments_org_reference'
    });
    await queryInterface.addIndex('payments', ['organization_id', 'customer_id'], {
      name: 'idx_payments_org_customer'
    });
    await queryInterface.addIndex('payments', ['organization_id', 'payment_status'], {
      name: 'idx_payments_org_status'
    });
    await queryInterface.addIndex('payments', ['organization_id', 'payment_date'], {
      name: 'idx_payments_org_date'
    });

    // 2. payment_allocations table
    await queryInterface.createTable('payment_allocations', {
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
      payment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'payments',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_number_snapshot: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      allocated_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      allocation_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'active'
      },
      allocated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      allocated_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      reversed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      reversed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      reversal_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('payment_allocations', ['organization_id', 'payment_id'], {
      name: 'idx_allocations_org_payment'
    });
    await queryInterface.addIndex('payment_allocations', ['organization_id', 'invoice_id'], {
      name: 'idx_allocations_org_invoice'
    });

    // 3. payment_reversals table
    await queryInterface.createTable('payment_reversals', {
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
      payment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'payments',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      reversal_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      reversal_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      reversal_reason: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      reversal_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'completed'
      },
      reversed_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      reversed_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      external_reference: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('payment_reversals', ['organization_id', 'payment_id'], {
      name: 'idx_reversals_org_payment'
    });

    // 4. payment_refunds table
    await queryInterface.createTable('payment_refunds', {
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
      payment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'payments',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      refund_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      refund_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      refund_reason: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      refund_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'completed'
      },
      refunded_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      refunded_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('payment_refunds', ['organization_id', 'payment_id'], {
      name: 'idx_refunds_org_payment'
    });

    // 5. payment_activity table
    await queryInterface.createTable('payment_activity', {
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
      payment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'payments',
          key: 'id'
        },
        onDelete: 'CASCADE'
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
      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },
      performed_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('payment_activity', ['organization_id', 'payment_id'], {
      name: 'idx_activity_org_payment'
    });

    // 6. payment_reference_sequences table
    await queryInterface.createTable('payment_reference_sequences', {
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
      prefix: {
        type: Sequelize.STRING(16),
        allowNull: false,
        defaultValue: 'PAY'
      },
      last_sequence: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('payment_reference_sequences', ['organization_id', 'prefix'], {
      unique: true,
      name: 'idx_payment_sequences_org_prefix'
    });

    // 7. outbox_events table
    await queryInterface.createTable('outbox_events', {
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
      event_id: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true
      },
      event_type: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(64),
        allowNull: false,
        defaultValue: 'payment'
      },
      aggregate_id: {
        type: Sequelize.STRING(64),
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
      retry_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      last_error: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('outbox_events', ['status', 'created_at'], {
      name: 'idx_payments_outbox_status_created'
    });

    // 8. processed_events table
    await queryInterface.createTable('processed_events', {
      event_id: {
        type: Sequelize.STRING(64),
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
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('payment_reference_sequences');
    await queryInterface.dropTable('payment_activity');
    await queryInterface.dropTable('payment_refunds');
    await queryInterface.dropTable('payment_reversals');
    await queryInterface.dropTable('payment_allocations');
    await queryInterface.dropTable('payments');
  }
};
