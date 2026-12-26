'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('import_jobs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      created_by: { type: Sequelize.UUID, allowNull: false },
      import_type: { type: Sequelize.ENUM('customers', 'products', 'invoices'), allowNull: false },
      file_name: { type: Sequelize.STRING(255), allowNull: false },
      mime_type: { type: Sequelize.STRING(120), allowNull: false },
      status: {
        type: Sequelize.ENUM(
          'UPLOADED',
          'VALIDATING',
          'VALIDATION_FAILED',
          'READY',
          'PROCESSING',
          'COMPLETED',
          'COMPLETED_WITH_ERRORS',
          'FAILED',
          'CANCELLED'
        ),
        allowNull: false,
        defaultValue: 'UPLOADED'
      },
      column_mapping: { type: Sequelize.JSON, allowNull: false },
      total_rows: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      valid_rows: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      invalid_rows: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      imported_rows: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('import_jobs', ['organization_id', 'status'], {
      name: 'idx_import_jobs_org_status'
    });

    await queryInterface.createTable('import_rows', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      job_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'import_jobs', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      row_number: { type: Sequelize.INTEGER, allowNull: false },
      raw_payload: { type: Sequelize.JSON, allowNull: false },
      mapped_payload: { type: Sequelize.JSON, allowNull: false },
      status: {
        type: Sequelize.ENUM('PENDING', 'VALID', 'INVALID', 'IMPORTED', 'SKIPPED_DUPLICATE', 'FAILED'),
        allowNull: false,
        defaultValue: 'PENDING'
      },
      error_message: { type: Sequelize.TEXT, allowNull: true },
      idempotency_key: { type: Sequelize.STRING(128), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('import_rows', ['job_id', 'row_number'], {
      name: 'idx_import_rows_job_row'
    });
    await queryInterface.addIndex('import_rows', ['organization_id', 'idempotency_key'], {
      name: 'idx_import_rows_org_idem'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('import_rows');
    await queryInterface.dropTable('import_jobs');
  }
};
