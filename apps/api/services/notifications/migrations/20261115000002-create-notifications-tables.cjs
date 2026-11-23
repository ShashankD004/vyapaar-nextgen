'use strict';

/**
 * Migration: Create Notifications Service Tables
 * - notifications (in-app alerts and notifications)
 * - notification_preferences (per-user category & channel settings)
 * - outbox_events (CloudEvents transactional outbox)
 * - processed_events (AMQP consumer deduplication)
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. notifications
    await queryInterface.createTable('notifications', {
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
      recipient_id: {
        type: Sequelize.STRING,
        allowNull: false
      },
      category: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'system'
      },
      priority: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'normal'
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      body: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      action_url: {
        type: Sequelize.STRING,
        allowNull: true
      },
      resource_type: {
        type: Sequelize.STRING,
        allowNull: true
      },
      resource_id: {
        type: Sequelize.STRING,
        allowNull: true
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'unread'
      },
      read_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      archived_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      data: {
        type: Sequelize.JSON,
        allowNull: true
      },
      source_event_id: {
        type: Sequelize.STRING,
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

    await queryInterface.addIndex('notifications', ['organization_id', 'recipient_id', 'status'], {
      name: 'idx_notifications_org_recip_status'
    });
    await queryInterface.addIndex('notifications', ['organization_id', 'recipient_id', 'created_at'], {
      name: 'idx_notifications_org_recip_created'
    });
    await queryInterface.addIndex('notifications', ['source_event_id'], {
      name: 'idx_notifications_source_event'
    });

    // 2. notification_preferences
    await queryInterface.createTable('notification_preferences', {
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
      user_id: {
        type: Sequelize.STRING,
        allowNull: false
      },
      enabled_categories: {
        type: Sequelize.JSON,
        allowNull: false
      },
      min_priority: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'low'
      },
      in_app_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      sound_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      quiet_hours_enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      quiet_hours_start: {
        type: Sequelize.STRING,
        allowNull: true
      },
      quiet_hours_end: {
        type: Sequelize.STRING,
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

    await queryInterface.addIndex('notification_preferences', ['organization_id', 'user_id'], {
      name: 'idx_notif_pref_org_user',
      unique: true
    });

    // 3. outbox_events
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING,
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.STRING,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING,
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      status: {
        type: Sequelize.STRING,
        defaultValue: 'PENDING',
        allowNull: false
      },
      retry_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false
      },
      published_at: {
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

    // 4. processed_events
    await queryInterface.createTable('processed_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_id: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      handler_name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      processed_at: {
        type: Sequelize.DATE,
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('notification_preferences');
    await queryInterface.dropTable('notifications');
  }
};
