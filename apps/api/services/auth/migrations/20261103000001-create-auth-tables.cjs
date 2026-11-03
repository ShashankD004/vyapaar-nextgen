'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. auth_users
    await queryInterface.createTable('auth_users', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      first_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      last_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true
      },
      password_hash: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('pending_verification', 'active', 'disabled', 'locked'),
        defaultValue: 'pending_verification',
        allowNull: false
      },
      email_verified_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      last_login_at: {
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

    await queryInterface.addIndex('auth_users', ['email'], { unique: true, name: 'auth_users_email_uq' });
    await queryInterface.addIndex('auth_users', ['status'], { name: 'auth_users_status_idx' });

    // 2. auth_refresh_sessions
    await queryInterface.createTable('auth_refresh_sessions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'auth_users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true
      },
      token_family_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      revoked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      replaced_by_session_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      last_used_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      device_info: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      created_ip: {
        type: Sequelize.STRING(45),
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

    await queryInterface.addIndex('auth_refresh_sessions', ['token_hash'], { unique: true, name: 'auth_sessions_token_hash_uq' });
    await queryInterface.addIndex('auth_refresh_sessions', ['user_id'], { name: 'auth_sessions_user_id_idx' });
    await queryInterface.addIndex('auth_refresh_sessions', ['token_family_id'], { name: 'auth_sessions_family_id_idx' });
    await queryInterface.addIndex('auth_refresh_sessions', ['expires_at'], { name: 'auth_sessions_expires_at_idx' });

    // 3. auth_password_reset_tokens
    await queryInterface.createTable('auth_password_reset_tokens', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'auth_users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      used_at: {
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

    await queryInterface.addIndex('auth_password_reset_tokens', ['token_hash'], { unique: true, name: 'auth_reset_tokens_hash_uq' });
    await queryInterface.addIndex('auth_password_reset_tokens', ['user_id'], { name: 'auth_reset_tokens_user_id_idx' });
    await queryInterface.addIndex('auth_password_reset_tokens', ['expires_at'], { name: 'auth_reset_tokens_expires_at_idx' });

    // 4. auth_email_verification_tokens
    await queryInterface.createTable('auth_email_verification_tokens', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'auth_users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true
      },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      used_at: {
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

    await queryInterface.addIndex('auth_email_verification_tokens', ['token_hash'], { unique: true, name: 'auth_verify_tokens_hash_uq' });
    await queryInterface.addIndex('auth_email_verification_tokens', ['user_id'], { name: 'auth_verify_tokens_user_id_idx' });
    await queryInterface.addIndex('auth_email_verification_tokens', ['expires_at'], { name: 'auth_verify_tokens_expires_at_idx' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('auth_email_verification_tokens');
    await queryInterface.dropTable('auth_password_reset_tokens');
    await queryInterface.dropTable('auth_refresh_sessions');
    await queryInterface.dropTable('auth_users');
  }
};

