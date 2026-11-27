'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('subscription_plans', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      plan_code: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      billing_interval: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'monthly' },
      billing_interval_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'INR' },
      base_price: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      tax_rate_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 18.0 },
      trial_days: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 14 },
      version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_public: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_custom_plan: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      features: { type: Sequelize.JSONB || Sequelize.JSON, allowNull: false, defaultValue: {} },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('subscriptions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      plan_id: { type: Sequelize.UUID, allowNull: false },
      plan_code: { type: Sequelize.STRING(60), allowNull: false },
      status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'PENDING_ACTIVATION' },
      billing_interval: { type: Sequelize.STRING(24), allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'INR' },
      base_price_snapshot: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      discount_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
      tax_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
      total_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      trial_start_at: { type: Sequelize.DATE, allowNull: true },
      trial_end_at: { type: Sequelize.DATE, allowNull: true },
      current_period_start: { type: Sequelize.DATE, allowNull: true },
      current_period_end: { type: Sequelize.DATE, allowNull: true },
      next_billing_at: { type: Sequelize.DATE, allowNull: true },
      cancel_at_period_end: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      cancelled_at: { type: Sequelize.DATE, allowNull: true },
      ended_at: { type: Sequelize.DATE, allowNull: true },
      payment_status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'PENDING' },
      scheduled_downgrade_plan_code: { type: Sequelize.STRING(60), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('subscriptions', ['organization_id', 'status']);

    await queryInterface.createTable('subscription_entitlements', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      subscription_id: { type: Sequelize.UUID, allowNull: false },
      feature_code: { type: Sequelize.STRING(80), allowNull: false },
      enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      limit_value: { type: Sequelize.BIGINT, allowNull: true },
      unit: { type: Sequelize.STRING(30), allowNull: true },
      effective_from: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      effective_until: { type: Sequelize.DATE, allowNull: true },
      source_plan_version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_override: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('subscription_entitlements', ['organization_id', 'feature_code'], { unique: true });

    await queryInterface.createTable('subscription_usage_records', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      feature_code: { type: Sequelize.STRING(80), allowNull: false },
      period_key: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'current' },
      used_value: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      last_event_id: { type: Sequelize.STRING(128), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });
    await queryInterface.addIndex('subscription_usage_records', ['organization_id', 'feature_code', 'period_key'], {
      unique: true
    });

    await queryInterface.createTable('subscription_billing_records', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      subscription_id: { type: Sequelize.UUID, allowNull: false },
      billing_reference: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      plan_code: { type: Sequelize.STRING(60), allowNull: false },
      period_start: { type: Sequelize.DATE, allowNull: false },
      period_end: { type: Sequelize.DATE, allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'INR' },
      base_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      discount_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
      tax_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },
      total_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      payment_status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'PENDING' },
      payment_reference: { type: Sequelize.STRING(120), allowNull: true },
      payment_event_id: { type: Sequelize.STRING(128), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('subscription_history', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      subscription_id: { type: Sequelize.UUID, allowNull: false },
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
    await queryInterface.dropTable('subscription_history');
    await queryInterface.dropTable('subscription_billing_records');
    await queryInterface.dropTable('subscription_usage_records');
    await queryInterface.dropTable('subscription_entitlements');
    await queryInterface.dropTable('subscriptions');
    await queryInterface.dropTable('subscription_plans');
  }
};
