'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. organizations
    await queryInterface.createTable('organizations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      name: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      legal_name: {
        type: Sequelize.STRING(200),
        allowNull: true
      },
      organization_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true
      },
      business_email: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      business_phone: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      website: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      gstin: {
        type: Sequelize.STRING(15),
        allowNull: true
      },
      business_address: {
        type: Sequelize.JSON,
        allowNull: true
      },
      country: {
        type: Sequelize.STRING(10),
        defaultValue: 'IN',
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('active', 'suspended', 'archived'),
        defaultValue: 'active',
        allowNull: false
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('organizations', ['status'], { name: 'organizations_status_idx' });

    // 2. organization_members
    await queryInterface.createTable('organization_members', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'organizations',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      membership_status: {
        type: Sequelize.ENUM('active', 'invited', 'suspended', 'removed'),
        defaultValue: 'active',
        allowNull: false
      },
      membership_role: {
        type: Sequelize.ENUM('owner', 'admin', 'member'),
        defaultValue: 'member',
        allowNull: false
      },
      joined_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      invited_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('organization_members', ['organization_id', 'user_id'], {
      unique: true,
      name: 'org_members_org_user_uq'
    });
    await queryInterface.addIndex('organization_members', ['user_id'], { name: 'org_members_user_idx' });
    await queryInterface.addIndex('organization_members', ['organization_id', 'membership_status'], {
      name: 'org_members_status_idx'
    });

    // 3. organization_invitations
    await queryInterface.createTable('organization_invitations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'organizations',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      invited_email: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      invited_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invitation_token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true
      },
      proposed_membership_role: {
        type: Sequelize.ENUM('owner', 'admin', 'member'),
        defaultValue: 'member',
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('pending', 'accepted', 'expired', 'revoked'),
        defaultValue: 'pending',
        allowNull: false
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      accepted_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      revoked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('organization_invitations', ['organization_id', 'invited_email'], {
      name: 'org_invites_org_email_idx'
    });

    // 4. organization_settings
    await queryInterface.createTable('organization_settings', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: {
          model: 'organizations',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      default_currency: {
        type: Sequelize.STRING(3),
        defaultValue: 'INR',
        allowNull: false
      },
      timezone: {
        type: Sequelize.STRING(50),
        defaultValue: 'Asia/Kolkata',
        allowNull: false
      },
      date_format: {
        type: Sequelize.STRING(20),
        defaultValue: 'DD/MM/YYYY',
        allowNull: false
      },
      fiscal_year_start_month: {
        type: Sequelize.INTEGER,
        defaultValue: 4,
        allowNull: false
      },
      default_language: {
        type: Sequelize.STRING(10),
        defaultValue: 'en',
        allowNull: false
      },
      notification_preferences: {
        type: Sequelize.JSON,
        defaultValue: { email: true, inApp: true },
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // 5. outbox_events
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(50),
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
        type: Sequelize.ENUM('pending', 'published', 'failed'),
        defaultValue: 'pending',
        allowNull: false
      },
      retry_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false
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
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('outbox_events', ['status', 'created_at'], {
      name: 'outbox_status_created_idx'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('organization_settings');
    await queryInterface.dropTable('organization_invitations');
    await queryInterface.dropTable('organization_members');
    await queryInterface.dropTable('organizations');
  }
};

