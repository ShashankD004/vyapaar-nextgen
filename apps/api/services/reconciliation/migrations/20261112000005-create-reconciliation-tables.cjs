'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. bank_accounts table
    await queryInterface.createTable('bank_accounts', {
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
      account_name: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      bank_name: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      account_identifier_masked: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      account_number_hash: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      account_currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      account_type: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'current'
      },
      account_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'active'
      },
      current_balance: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      notes: {
        type: Sequelize.TEXT,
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
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('bank_accounts', ['organization_id', 'account_status'], {
      name: 'idx_bank_accounts_org_status'
    });
    await queryInterface.addIndex('bank_accounts', ['organization_id', 'account_identifier_masked'], {
      name: 'idx_bank_accounts_org_identifier'
    });

    // 2. bank_statements table
    await queryInterface.createTable('bank_statements', {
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
      bank_account_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      statement_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      file_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      file_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      file_format: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'csv'
      },
      statement_start_date: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      statement_end_date: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      opening_balance: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      closing_balance: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      total_credit: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      total_debit: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      total_rows: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      imported_rows: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      duplicate_rows: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      invalid_rows: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      column_mapping: {
        type: Sequelize.JSON,
        allowNull: true
      },
      validation_errors: {
        type: Sequelize.JSON,
        allowNull: true
      },
      processing_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'uploaded'
      },
      reconciliation_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'unreconciled'
      },
      imported_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      imported_by: {
        type: Sequelize.UUID,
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

    await queryInterface.addIndex('bank_statements', ['organization_id', 'file_hash'], {
      name: 'idx_bank_statements_org_hash'
    });
    await queryInterface.addIndex('bank_statements', ['organization_id', 'bank_account_id'], {
      name: 'idx_bank_statements_org_account'
    });
    await queryInterface.addIndex('bank_statements', ['organization_id', 'statement_reference'], {
      name: 'idx_bank_statements_org_ref'
    });

    // 3. bank_transactions table
    await queryInterface.createTable('bank_transactions', {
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
      statement_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      bank_account_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      external_transaction_id: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      transaction_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      value_date: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      normalized_description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      transaction_reference: {
        type: Sequelize.STRING(128),
        allowNull: true
      },
      counterparty_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      credit_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      debit_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      transaction_type: {
        type: Sequelize.STRING(16),
        allowNull: false
      },
      transaction_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      matching_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'unmatched'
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

    await queryInterface.addIndex('bank_transactions', ['organization_id', 'statement_id'], {
      name: 'idx_bank_transactions_org_stmt'
    });
    await queryInterface.addIndex('bank_transactions', ['organization_id', 'matching_status'], {
      name: 'idx_bank_transactions_org_status'
    });
    await queryInterface.addIndex('bank_transactions', ['organization_id', 'transaction_hash'], {
      name: 'idx_bank_transactions_org_hash'
    });

    // 4. reconciliation_sessions table
    await queryInterface.createTable('reconciliation_sessions', {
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
      bank_account_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      statement_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      session_reference: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      period_start: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      period_end: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      total_bank_transactions: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      matched_transactions: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      unmatched_transactions: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      discrepancy_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      total_statement_credits: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      total_statement_debits: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      matched_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      reconciliation_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'draft'
      },
      started_at: {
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
      approved_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      approved_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      approval_notes: {
        type: Sequelize.TEXT,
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
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('reconciliation_sessions', ['organization_id', 'reconciliation_status'], {
      name: 'idx_rec_sessions_org_status'
    });

    // 5. reconciliation_matches table
    await queryInterface.createTable('reconciliation_matches', {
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
      reconciliation_session_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      bank_transaction_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      payment_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      payment_reference_snapshot: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      match_type: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'auto'
      },
      matched_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      confidence_score: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 100
      },
      rule_applied: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      match_reason: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      scoring_breakdown: {
        type: Sequelize.JSON,
        allowNull: true
      },
      match_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'suggested'
      },
      matched_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      matched_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      approved_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      approved_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      reversal_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      reversed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      reversed_at: {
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

    await queryInterface.addIndex('reconciliation_matches', ['organization_id', 'bank_transaction_id'], {
      name: 'idx_rec_matches_org_tx'
    });
    await queryInterface.addIndex('reconciliation_matches', ['organization_id', 'payment_id'], {
      name: 'idx_rec_matches_org_payment'
    });
    await queryInterface.addIndex('reconciliation_matches', ['organization_id', 'match_status'], {
      name: 'idx_rec_matches_org_status'
    });

    // 6. reconciliation_exceptions table
    await queryInterface.createTable('reconciliation_exceptions', {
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
      reconciliation_session_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      bank_transaction_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      payment_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      exception_type: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      severity: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'medium'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      discrepancy_amount: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      resolution_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'open'
      },
      resolution_notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      assigned_to: {
        type: Sequelize.UUID,
        allowNull: true
      },
      resolved_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      resolved_at: {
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

    await queryInterface.addIndex('reconciliation_exceptions', ['organization_id', 'resolution_status'], {
      name: 'idx_rec_exceptions_org_status'
    });

    // 7. reconciliation_activity table
    await queryInterface.createTable('reconciliation_activity', {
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
      session_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      statement_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      bank_transaction_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      match_id: {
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
        type: Sequelize.STRING(64),
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('reconciliation_activity', ['organization_id', 'session_id'], {
      name: 'idx_rec_activity_org_session'
    });

    // 8. reconciliation_sequences table
    await queryInterface.createTable('reconciliation_sequences', {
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
        type: Sequelize.STRING(32),
        allowNull: false
      },
      next_val: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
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

    await queryInterface.addIndex('reconciliation_sequences', ['organization_id', 'prefix'], {
      unique: true,
      name: 'uq_rec_sequences_org_prefix'
    });

    // 9. outbox_events table
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.UUID,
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
      error: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('outbox_events', ['status', 'created_at'], {
      name: 'idx_outbox_rec_status_created'
    });

    // 10. processed_events table
    await queryInterface.createTable('processed_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_id: {
        type: Sequelize.STRING(128),
        allowNull: false,
        unique: true
      },
      event_type: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      processed_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('reconciliation_sequences');
    await queryInterface.dropTable('reconciliation_activity');
    await queryInterface.dropTable('reconciliation_exceptions');
    await queryInterface.dropTable('reconciliation_matches');
    await queryInterface.dropTable('reconciliation_sessions');
    await queryInterface.dropTable('bank_transactions');
    await queryInterface.dropTable('bank_statements');
    await queryInterface.dropTable('bank_accounts');
  }
};
