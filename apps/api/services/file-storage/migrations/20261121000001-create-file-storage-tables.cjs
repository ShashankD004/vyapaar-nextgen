'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('file_records', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      uploaded_by: { type: Sequelize.UUID, allowNull: false },
      owner_service: { type: Sequelize.STRING(80), allowNull: false, defaultValue: 'general' },
      owner_resource_type: { type: Sequelize.STRING(80), allowNull: true },
      owner_resource_id: { type: Sequelize.STRING(120), allowNull: true },
      original_file_name: { type: Sequelize.STRING(255), allowNull: false },
      stored_file_name: { type: Sequelize.STRING(255), allowNull: false },
      storage_provider: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'local' },
      storage_key: { type: Sequelize.STRING(500), allowNull: false, unique: true },
      mime_type: { type: Sequelize.STRING(120), allowNull: false },
      file_extension: { type: Sequelize.STRING(20), allowNull: false },
      file_size: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      checksum_algorithm: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'sha256' },
      checksum: { type: Sequelize.STRING(128), allowNull: true },
      last_verified_at: { type: Sequelize.DATE, allowNull: true },
      last_verification_result: { type: Sequelize.STRING(32), allowNull: true },
      status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'PENDING_UPLOAD' },
      validation_status: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'pending' },
      scan_status: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'scan_unavailable' },
      scan_checked_at: { type: Sequelize.DATE, allowNull: true },
      rejection_reason: { type: Sequelize.TEXT, allowNull: true },
      classification: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'internal' },
      visibility: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'organization' },
      retention_policy: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'standard' },
      legal_hold: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      current_version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('file_records', ['organization_id', 'status']);

    await queryInterface.createTable('file_versions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      file_id: { type: Sequelize.UUID, allowNull: false },
      version_number: { type: Sequelize.INTEGER, allowNull: false },
      storage_key: { type: Sequelize.STRING(500), allowNull: false },
      file_size: { type: Sequelize.BIGINT, allowNull: false },
      checksum: { type: Sequelize.STRING(128), allowNull: false },
      uploaded_by: { type: Sequelize.UUID, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('file_versions', ['file_id', 'version_number'], { unique: true });

    await queryInterface.createTable('upload_sessions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      file_id: { type: Sequelize.UUID, allowNull: false },
      uploaded_by: { type: Sequelize.UUID, allowNull: false },
      reserved_bytes: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'PENDING' },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('file_shares', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      file_id: { type: Sequelize.UUID, allowNull: false },
      created_by: { type: Sequelize.UUID, allowNull: false },
      recipient_user_id: { type: Sequelize.UUID, allowNull: true },
      share_token_hash: { type: Sequelize.STRING(128), allowNull: false, unique: true },
      max_downloads: { type: Sequelize.INTEGER, allowNull: true },
      download_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      revoked_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('file_access_logs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      file_id: { type: Sequelize.UUID, allowNull: false },
      actor_user_id: { type: Sequelize.UUID, allowNull: false },
      action: { type: Sequelize.STRING(60), allowNull: false },
      outcome: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'SUCCESS' },
      details: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: {} },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('outbox_events', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      aggregate_type: { type: Sequelize.STRING(80), allowNull: false },
      aggregate_id: { type: Sequelize.UUID, allowNull: false },
      event_type: { type: Sequelize.STRING(120), allowNull: false },
      routing_key: { type: Sequelize.STRING(120), allowNull: false },
      payload: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false },
      status: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'pending' },
      attempts: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      published_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('processed_events', {
      event_id: { type: Sequelize.STRING(128), primaryKey: true },
      event_type: { type: Sequelize.STRING(120), allowNull: false },
      processed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('file_access_logs');
    await queryInterface.dropTable('file_shares');
    await queryInterface.dropTable('upload_sessions');
    await queryInterface.dropTable('file_versions');
    await queryInterface.dropTable('file_records');
  }
};
