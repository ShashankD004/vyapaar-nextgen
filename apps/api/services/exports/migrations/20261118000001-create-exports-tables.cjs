'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('export_jobs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      requested_by: { type: Sequelize.UUID, allowNull: false },
      export_name: { type: Sequelize.STRING(180), allowNull: false },
      export_type: { type: Sequelize.STRING(50), allowNull: false },
      source_service: { type: Sequelize.STRING(50), allowNull: false },
      format: { type: Sequelize.ENUM('csv', 'xlsx', 'pdf', 'json'), allowNull: false },
      filters: { type: Sequelize.JSON, allowNull: true },
      selected_columns: { type: Sequelize.JSON, allowNull: false },
      status: {
        type: Sequelize.ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'),
        allowNull: false,
        defaultValue: 'QUEUED'
      },
      progress: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      total_records: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      processed_records: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      file_storage_key: { type: Sequelize.STRING(255), allowNull: true },
      file_name: { type: Sequelize.STRING(255), allowNull: true },
      file_size: { type: Sequelize.INTEGER, allowNull: true },
      checksum: { type: Sequelize.STRING(128), allowNull: true },
      idempotency_key: { type: Sequelize.STRING(128), allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      failure_code: { type: Sequelize.STRING(64), allowNull: true },
      failure_message: { type: Sequelize.TEXT, allowNull: true },
      correlation_id: { type: Sequelize.STRING(128), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('export_jobs', ['organization_id', 'requested_by'], {
      name: 'idx_export_jobs_org_user'
    });
    await queryInterface.addIndex('export_jobs', ['organization_id', 'status'], {
      name: 'idx_export_jobs_org_status'
    });
    await queryInterface.addIndex('export_jobs', ['organization_id', 'idempotency_key'], {
      unique: true,
      name: 'idx_export_jobs_org_idempotency'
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
    await queryInterface.dropTable('export_jobs');
  }
};
