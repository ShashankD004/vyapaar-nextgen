'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('workflow_definitions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      code: { type: Sequelize.STRING(100), allowNull: false },
      name: { type: Sequelize.STRING(200), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      domain: { type: Sequelize.STRING(64), allowNull: false, defaultValue: 'general' },
      version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_system_workflow: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      trigger_event: { type: Sequelize.STRING(120), allowNull: true },
      allow_self_approval: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      steps: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: [] },
      condition_schema: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: {} },
      created_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('workflow_definitions', ['organization_id', 'code', 'version'], { unique: true });

    await queryInterface.createTable('workflow_instances', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      definition_id: { type: Sequelize.UUID, allowNull: false },
      definition_code: { type: Sequelize.STRING(100), allowNull: false },
      definition_version: { type: Sequelize.INTEGER, allowNull: false },
      definition_snapshot: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: {} },
      entity_type: { type: Sequelize.STRING(80), allowNull: false },
      entity_id: { type: Sequelize.STRING(120), allowNull: false },
      trigger_event: { type: Sequelize.STRING(120), allowNull: true },
      status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'running' },
      current_step_index: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      context_payload: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: {} },
      initiated_by: { type: Sequelize.UUID, allowNull: true },
      error_message: { type: Sequelize.TEXT, allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('workflow_instances', ['organization_id', 'status']);

    await queryInterface.createTable('workflow_tasks', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      instance_id: { type: Sequelize.UUID, allowNull: false },
      step_index: { type: Sequelize.INTEGER, allowNull: false },
      step_key: { type: Sequelize.STRING(100), allowNull: false },
      step_name: { type: Sequelize.STRING(200), allowNull: false },
      step_type: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'approval' },
      assigned_role: { type: Sequelize.STRING(80), allowNull: true },
      assigned_user_id: { type: Sequelize.UUID, allowNull: true },
      required_permission: { type: Sequelize.STRING(120), allowNull: true },
      status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'pending' },
      due_at: { type: Sequelize.DATE, allowNull: true },
      escalated_at: { type: Sequelize.DATE, allowNull: true },
      escalate_to_role: { type: Sequelize.STRING(80), allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      completed_by: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('workflow_tasks', ['organization_id', 'status']);

    await queryInterface.createTable('workflow_decisions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      instance_id: { type: Sequelize.UUID, allowNull: false },
      task_id: { type: Sequelize.UUID, allowNull: false },
      actor_user_id: { type: Sequelize.UUID, allowNull: false },
      decision: { type: Sequelize.STRING(32), allowNull: false },
      comment: { type: Sequelize.TEXT, allowNull: true },
      metadata: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: {} },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('workflow_history', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      instance_id: { type: Sequelize.UUID, allowNull: false },
      event_type: { type: Sequelize.STRING(100), allowNull: false },
      actor_user_id: { type: Sequelize.UUID, allowNull: true },
      summary: { type: Sequelize.STRING(500), allowNull: false },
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
    await queryInterface.dropTable('workflow_history');
    await queryInterface.dropTable('workflow_decisions');
    await queryInterface.dropTable('workflow_tasks');
    await queryInterface.dropTable('workflow_instances');
    await queryInterface.dropTable('workflow_definitions');
  }
};
