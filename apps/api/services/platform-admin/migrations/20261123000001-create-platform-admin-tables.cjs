'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('platform_admin_profiles', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: { type: Sequelize.UUID, allowNull: false, unique: true },
      email: { type: Sequelize.STRING(200), allowNull: false, unique: true },
      full_name: { type: Sequelize.STRING(150), allowNull: false },
      platform_role: { type: Sequelize.STRING(50), allowNull: false },
      status: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'ACTIVE' },
      created_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('organization_admin_actions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      action_type: { type: Sequelize.STRING(40), allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      actor_admin_id: { type: Sequelize.UUID, allowNull: false },
      previous_status: { type: Sequelize.STRING(40), allowNull: true },
      new_status: { type: Sequelize.STRING(40), allowNull: true },
      upstream_synced: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_feature_flags', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      flag_key: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      rollout_percent: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      target_organizations: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: [] },
      target_environments: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: [] },
      version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      active_from: { type: Sequelize.DATE, allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      updated_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_feature_flag_versions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      flag_id: { type: Sequelize.UUID, allowNull: false },
      version: { type: Sequelize.INTEGER, allowNull: false },
      snapshot: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false },
      changed_by: { type: Sequelize.UUID, allowNull: true },
      reason: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_configurations', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      config_key: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      category: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'general' },
      scope: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'platform' },
      value_type: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'string' },
      value: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false },
      is_secret: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      updated_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_configuration_versions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      configuration_id: { type: Sequelize.UUID, allowNull: false },
      version: { type: Sequelize.INTEGER, allowNull: false },
      value: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false },
      changed_by: { type: Sequelize.UUID, allowNull: true },
      reason: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_support_cases', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      case_number: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      category: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'GENERAL_SUPPORT' },
      priority: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'MEDIUM' },
      status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'OPEN' },
      subject: { type: Sequelize.STRING(250), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      created_by_admin_id: { type: Sequelize.UUID, allowNull: false },
      assigned_admin_id: { type: Sequelize.UUID, allowNull: true },
      escalated_at: { type: Sequelize.DATE, allowNull: true },
      resolved_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_support_notes', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      case_id: { type: Sequelize.UUID, allowNull: false },
      author_admin_id: { type: Sequelize.UUID, allowNull: false },
      note: { type: Sequelize.TEXT, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_break_glass_requests', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      target_organization_id: { type: Sequelize.UUID, allowNull: false },
      requested_by_admin_id: { type: Sequelize.UUID, allowNull: false },
      approved_by_admin_id: { type: Sequelize.UUID, allowNull: true },
      revoked_by_admin_id: { type: Sequelize.UUID, allowNull: true },
      reason: { type: Sequelize.TEXT, allowNull: false },
      scope: { type: Sequelize.STRING(150), allowNull: false },
      status: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'PENDING' },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      revoked_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('platform_security_incidents', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      title: { type: Sequelize.STRING(250), allowNull: false },
      signal_type: { type: Sequelize.STRING(80), allowNull: false },
      severity: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'MEDIUM' },
      status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'SIGNAL_DETECTED' },
      organization_id: { type: Sequelize.UUID, allowNull: true },
      assigned_admin_id: { type: Sequelize.UUID, allowNull: true },
      investigation_notes: { type: Sequelize.TEXT, allowNull: true },
      evidence_refs: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: [] },
      created_by_admin_id: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('outbox_events', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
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
    await queryInterface.dropTable('platform_security_incidents');
    await queryInterface.dropTable('platform_break_glass_requests');
    await queryInterface.dropTable('platform_support_notes');
    await queryInterface.dropTable('platform_support_cases');
    await queryInterface.dropTable('platform_configuration_versions');
    await queryInterface.dropTable('platform_configurations');
    await queryInterface.dropTable('platform_feature_flag_versions');
    await queryInterface.dropTable('platform_feature_flags');
    await queryInterface.dropTable('organization_admin_actions');
    await queryInterface.dropTable('platform_admin_profiles');
  }
};
