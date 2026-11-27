'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. credit_notes
    await queryInterface.createTable('credit_notes', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      credit_note_number: { type: Sequelize.STRING(64), allowNull: true },
      draft_reference: { type: Sequelize.STRING(64), allowNull: false },
      invoice_id: { type: Sequelize.UUID, allowNull: false },
      invoice_number_snapshot: { type: Sequelize.STRING(64), allowNull: false },
      invoice_date_snapshot: { type: Sequelize.DATEONLY, allowNull: false },
      customer_id: { type: Sequelize.UUID, allowNull: false },
      customer_name: { type: Sequelize.STRING(255), allowNull: false },
      customer_gstin: { type: Sequelize.STRING(20), allowNull: true },
      customer_snapshot: { type: Sequelize.JSON, allowNull: false },
      supplier_snapshot: { type: Sequelize.JSON, allowNull: true },
      supply_type: {
        type: Sequelize.ENUM('intra_state', 'inter_state', 'export'),
        allowNull: false,
        defaultValue: 'intra_state'
      },
      place_of_supply: { type: Sequelize.STRING(100), allowNull: true },
      is_tax_inclusive: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: {
        type: Sequelize.ENUM(
          'DRAFT',
          'PENDING_APPROVAL',
          'APPROVED',
          'ISSUED',
          'PARTIALLY_APPLIED',
          'FULLY_APPLIED',
          'VOIDED'
        ),
        allowNull: false,
        defaultValue: 'DRAFT'
      },
      issue_date: { type: Sequelize.DATEONLY, allowNull: false },
      reason_code: { type: Sequelize.STRING(50), allowNull: false },
      reason_description: { type: Sequelize.TEXT, allowNull: true },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'INR' },
      subtotal: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      discount_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      taxable_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      tax_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      total_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      applied_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      remaining_credit_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      idempotency_key: { type: Sequelize.STRING(128), allowNull: true },
      created_by: { type: Sequelize.UUID, allowNull: true },
      submitted_by: { type: Sequelize.UUID, allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      approved_by: { type: Sequelize.UUID, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      rejected_by: { type: Sequelize.UUID, allowNull: true },
      rejected_at: { type: Sequelize.DATE, allowNull: true },
      rejection_reason: { type: Sequelize.TEXT, allowNull: true },
      issued_by: { type: Sequelize.UUID, allowNull: true },
      issued_at: { type: Sequelize.DATE, allowNull: true },
      voided_by: { type: Sequelize.UUID, allowNull: true },
      voided_at: { type: Sequelize.DATE, allowNull: true },
      void_reason: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('credit_notes', ['organization_id', 'credit_note_number'], {
      unique: true,
      name: 'idx_cn_org_number_unique'
    });
    await queryInterface.addIndex('credit_notes', ['organization_id', 'draft_reference'], {
      unique: true,
      name: 'idx_cn_org_draft_unique'
    });
    await queryInterface.addIndex('credit_notes', ['organization_id', 'invoice_id'], {
      name: 'idx_cn_org_invoice'
    });
    await queryInterface.addIndex('credit_notes', ['organization_id', 'customer_id'], {
      name: 'idx_cn_org_customer'
    });
    await queryInterface.addIndex('credit_notes', ['organization_id', 'status'], {
      name: 'idx_cn_org_status'
    });
    await queryInterface.addIndex('credit_notes', ['organization_id', 'idempotency_key'], {
      unique: true,
      name: 'idx_cn_org_idempotency'
    });

    // 2. credit_note_lines
    await queryInterface.createTable('credit_note_lines', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      credit_note_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'credit_notes', key: 'id' },
        onDelete: 'CASCADE'
      },
      line_number: { type: Sequelize.INTEGER, allowNull: false },
      original_invoice_line_id: { type: Sequelize.UUID, allowNull: true },
      product_id: { type: Sequelize.UUID, allowNull: true },
      sku_snapshot: { type: Sequelize.STRING(64), allowNull: true },
      product_name_snapshot: { type: Sequelize.STRING(255), allowNull: false },
      description_snapshot: { type: Sequelize.TEXT, allowNull: true },
      hsn_sac_snapshot: { type: Sequelize.STRING(20), allowNull: true },
      unit_code_snapshot: { type: Sequelize.STRING(20), allowNull: true },
      quantity: { type: Sequelize.DECIMAL(18, 4), allowNull: false },
      unit_price: { type: Sequelize.DECIMAL(18, 4), allowNull: false },
      discount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      tax_code_snapshot: { type: Sequelize.STRING(40), allowNull: true },
      tax_rate_snapshot: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 0.0 },
      taxable_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      tax_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      line_subtotal: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      line_total: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0.0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('credit_note_lines', ['credit_note_id', 'line_number'], {
      name: 'idx_cn_lines_cn_line'
    });

    // 3. credit_note_tax_snapshots
    await queryInterface.createTable('credit_note_tax_snapshots', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      credit_note_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'credit_notes', key: 'id' },
        onDelete: 'CASCADE'
      },
      tax_component: { type: Sequelize.STRING(20), allowNull: false },
      tax_rate: { type: Sequelize.DECIMAL(6, 2), allowNull: false },
      taxable_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      tax_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    // 4. credit_note_applications
    await queryInterface.createTable('credit_note_applications', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      credit_note_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'credit_notes', key: 'id' },
        onDelete: 'CASCADE'
      },
      invoice_id: { type: Sequelize.UUID, allowNull: false },
      applied_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      applied_by: { type: Sequelize.UUID, allowNull: true },
      applied_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      idempotency_key: { type: Sequelize.STRING(128), allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('credit_note_applications', ['organization_id', 'idempotency_key'], {
      unique: true,
      name: 'idx_cn_app_org_idempotency'
    });

    // 5. credit_note_approval_configs
    await queryInterface.createTable('credit_note_approval_configs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false, unique: true },
      auto_approve_threshold: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 10000.0 },
      require_dual_control: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      updated_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    // 6. credit_note_number_sequences
    await queryInterface.createTable('credit_note_number_sequences', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      financial_year: { type: Sequelize.STRING(16), allowNull: false },
      prefix: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'CN' },
      last_number: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('credit_note_number_sequences', ['organization_id', 'financial_year'], {
      unique: true,
      name: 'idx_cn_seq_org_fy_unique'
    });

    // 7. credit_note_activities
    await queryInterface.createTable('credit_note_activities', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      credit_note_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'credit_notes', key: 'id' },
        onDelete: 'CASCADE'
      },
      activity_type: { type: Sequelize.STRING(64), allowNull: false },
      title: { type: Sequelize.STRING(255), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      metadata: { type: Sequelize.JSON, allowNull: true },
      performed_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    // 8. outbox_events
    await queryInterface.createTable('outbox_events', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      event_id: { type: Sequelize.UUID, allowNull: false, unique: true },
      event_type: { type: Sequelize.STRING(120), allowNull: false },
      aggregate_type: { type: Sequelize.STRING(80), allowNull: false },
      aggregate_id: { type: Sequelize.UUID, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: true },
      payload: { type: Sequelize.JSON, allowNull: false },
      status: { type: Sequelize.ENUM('pending', 'published', 'failed'), allowNull: false, defaultValue: 'pending' },
      attempts: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      published_at: { type: Sequelize.DATE, allowNull: true },
      last_error: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    // 9. processed_events
    await queryInterface.createTable('processed_events', {
      event_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      event_type: { type: Sequelize.STRING(120), allowNull: false },
      processed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('credit_note_activities');
    await queryInterface.dropTable('credit_note_number_sequences');
    await queryInterface.dropTable('credit_note_approval_configs');
    await queryInterface.dropTable('credit_note_applications');
    await queryInterface.dropTable('credit_note_tax_snapshots');
    await queryInterface.dropTable('credit_note_lines');
    await queryInterface.dropTable('credit_notes');
  }
};
