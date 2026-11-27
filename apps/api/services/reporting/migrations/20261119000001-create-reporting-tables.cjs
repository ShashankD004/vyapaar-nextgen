'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('report_definitions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: true },
      report_code: { type: Sequelize.STRING(80), allowNull: false },
      name: { type: Sequelize.STRING(180), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      category: { type: Sequelize.STRING(50), allowNull: false },
      source_services: { type: Sequelize.JSON, allowNull: false },
      supported_formats: { type: Sequelize.JSON, allowNull: false },
      supported_filters: { type: Sequelize.JSON, allowNull: false },
      allowed_columns: { type: Sequelize.JSON, allowNull: false },
      required_permissions: { type: Sequelize.JSON, allowNull: false },
      default_sort: { type: Sequelize.STRING(64), allowNull: true },
      is_system_report: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      schema_version: { type: Sequelize.STRING(20), allowNull: false, defaultValue: '1.0.0' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('report_definitions', ['organization_id', 'report_code'], {
      unique: true,
      name: 'idx_rep_def_org_code_unique'
    });

    await queryInterface.createTable('report_executions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      report_definition_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'report_definitions', key: 'id' },
        onDelete: 'CASCADE'
      },
      report_code: { type: Sequelize.STRING(80), allowNull: false },
      requested_by: { type: Sequelize.UUID, allowNull: false },
      schedule_id: { type: Sequelize.UUID, allowNull: true },
      filters: { type: Sequelize.JSON, allowNull: true },
      selected_columns: { type: Sequelize.JSON, allowNull: false },
      format: { type: Sequelize.ENUM('json', 'csv', 'xlsx', 'pdf'), allowNull: false, defaultValue: 'json' },
      execution_mode: { type: Sequelize.ENUM('live', 'snapshot', 'scheduled'), allowNull: false, defaultValue: 'live' },
      timezone: { type: Sequelize.STRING(64), allowNull: false, defaultValue: 'Asia/Kolkata' },
      status: {
        type: Sequelize.ENUM('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'),
        allowNull: false,
        defaultValue: 'QUEUED'
      },
      started_at: { type: Sequelize.DATE, allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      record_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      summary_metrics: { type: Sequelize.JSON, allowNull: true },
      result_rows: { type: Sequelize.JSON, allowNull: true },
      source_data_as_of: { type: Sequelize.DATE, allowNull: true },
      file_reference: { type: Sequelize.STRING(255), allowNull: true },
      export_job_id: { type: Sequelize.UUID, allowNull: true },
      failure_code: { type: Sequelize.STRING(64), allowNull: true },
      failure_message: { type: Sequelize.TEXT, allowNull: true },
      correlation_id: { type: Sequelize.STRING(128), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('report_executions', ['organization_id', 'status'], {
      name: 'idx_rep_exec_org_status'
    });

    await queryInterface.createTable('report_schedules', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      report_definition_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'report_definitions', key: 'id' },
        onDelete: 'CASCADE'
      },
      report_code: { type: Sequelize.STRING(80), allowNull: false },
      name: { type: Sequelize.STRING(180), allowNull: false },
      frequency: { type: Sequelize.ENUM('daily', 'weekly', 'monthly'), allowNull: false },
      run_time: { type: Sequelize.STRING(10), allowNull: false, defaultValue: '09:00' },
      day_of_week: { type: Sequelize.INTEGER, allowNull: true },
      day_of_month: { type: Sequelize.INTEGER, allowNull: true },
      timezone: { type: Sequelize.STRING(64), allowNull: false, defaultValue: 'Asia/Kolkata' },
      format: { type: Sequelize.ENUM('json', 'csv', 'xlsx', 'pdf'), allowNull: false, defaultValue: 'pdf' },
      filters: { type: Sequelize.JSON, allowNull: true },
      recipient_user_ids: { type: Sequelize.JSON, allowNull: false },
      is_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      next_run_at: { type: Sequelize.DATE, allowNull: false },
      last_run_at: { type: Sequelize.DATE, allowNull: true },
      last_run_status: { type: Sequelize.STRING(32), allowNull: true },
      created_by: { type: Sequelize.UUID, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('report_schedules', ['organization_id', 'is_enabled', 'next_run_at'], {
      name: 'idx_rep_sched_org_due'
    });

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

    await queryInterface.createTable('processed_events', {
      event_id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      event_type: { type: Sequelize.STRING(120), allowNull: false },
      processed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('report_schedules');
    await queryInterface.dropTable('report_executions');
    await queryInterface.dropTable('report_definitions');
  }
};
