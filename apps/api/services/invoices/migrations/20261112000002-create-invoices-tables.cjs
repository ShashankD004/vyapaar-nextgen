'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. invoices table
    await queryInterface.createTable('invoices', {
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
      invoice_number: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      draft_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      customer_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      customer_gstin: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      customer_snapshot: {
        type: Sequelize.JSON,
        allowNull: false
      },
      supply_type: {
        type: Sequelize.ENUM('intra_state', 'inter_state', 'export'),
        allowNull: false,
        defaultValue: 'intra_state'
      },
      place_of_supply: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      po_number: {
        type: Sequelize.STRING(80),
        allowNull: true
      },
      issue_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      payment_terms_days: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 30
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      discount_type: {
        type: Sequelize.ENUM('none', 'percentage', 'fixed'),
        allowNull: false,
        defaultValue: 'none'
      },
      discount_value: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      subtotal: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      discount_total: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      taxable_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      tax_total: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      round_off: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      grand_total: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      paid_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      credited_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      balance_due: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      status: {
        type: Sequelize.ENUM('draft', 'issued', 'partially_paid', 'paid', 'voided'),
        allowNull: false,
        defaultValue: 'draft'
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      terms_and_conditions: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      revised_from_invoice_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      issued_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      issued_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      voided_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      voided_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      void_reason: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true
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

    await queryInterface.addIndex('invoices', ['organization_id', 'invoice_number'], {
      unique: true,
      name: 'idx_invoices_org_number'
    });
    await queryInterface.addIndex('invoices', ['organization_id', 'status'], {
      name: 'idx_invoices_org_status'
    });
    await queryInterface.addIndex('invoices', ['organization_id', 'customer_id'], {
      name: 'idx_invoices_org_customer'
    });
    await queryInterface.addIndex('invoices', ['organization_id', 'due_date'], {
      name: 'idx_invoices_org_due_date'
    });

    // 2. invoice_lines table (stores immutable line snapshots once issued)
    await queryInterface.createTable('invoice_lines', {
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
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'invoices',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      line_number: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      sku_snapshot: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      name_snapshot: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      description_snapshot: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      hsn_sac_snapshot: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      unit_code_snapshot: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      quantity: {
        type: Sequelize.DECIMAL(18, 4),
        allowNull: false
      },
      unit_price: {
        type: Sequelize.DECIMAL(18, 4),
        allowNull: false
      },
      discount_type: {
        type: Sequelize.ENUM('none', 'percentage', 'fixed'),
        allowNull: false,
        defaultValue: 'none'
      },
      discount_value: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      discount_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      taxable_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      tax_rate: {
        type: Sequelize.DECIMAL(6, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      tax_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      line_total: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      product_snapshot: {
        type: Sequelize.JSON,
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

    await queryInterface.addIndex('invoice_lines', ['organization_id', 'invoice_id', 'line_number'], {
      name: 'idx_invoice_lines_org_inv_num'
    });

    // 3. invoice_number_sequences table
    await queryInterface.createTable('invoice_number_sequences', {
      organization_id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },
      prefix: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'INV'
      },
      last_sequence: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // 4. invoice_status_history table
    await queryInterface.createTable('invoice_status_history', {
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
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'invoices',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      from_status: {
        type: Sequelize.STRING(30),
        allowNull: true
      },
      to_status: {
        type: Sequelize.STRING(30),
        allowNull: false
      },
      reason: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      changed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      changed_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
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

    await queryInterface.addIndex('invoice_status_history', ['organization_id', 'invoice_id', 'changed_at'], {
      name: 'idx_invoice_status_hist_org_inv'
    });

    // 5. invoice_tax_snapshots table
    await queryInterface.createTable('invoice_tax_snapshots', {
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
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'invoices',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      tax_component: {
        type: Sequelize.STRING(30),
        allowNull: false
      },
      tax_rate: {
        type: Sequelize.DECIMAL(6, 2),
        allowNull: false
      },
      taxable_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      tax_amount: {
        type: Sequelize.DECIMAL(18, 2),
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

    // 6. invoice_activity table
    await queryInterface.createTable('invoice_activity', {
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
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'invoices',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      activity_type: {
        type: Sequelize.STRING(60),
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

    await queryInterface.addIndex('invoice_activity', ['organization_id', 'invoice_id', 'created_at'], {
      name: 'idx_invoice_activity_org_inv'
    });

    // 7. outbox_events table
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true
      },
      event_type: {
        type: Sequelize.STRING(120),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(60),
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('pending', 'published', 'failed'),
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
      name: 'idx_invoices_outbox_status_created'
    });

    // 8. processed_events table (consumer idempotency)
    await queryInterface.createTable('processed_events', {
      event_id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING(120),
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
    await queryInterface.dropTable('invoice_activity');
    await queryInterface.dropTable('invoice_tax_snapshots');
    await queryInterface.dropTable('invoice_status_history');
    await queryInterface.dropTable('invoice_number_sequences');
    await queryInterface.dropTable('invoice_lines');
    await queryInterface.dropTable('invoices');
  }
};
