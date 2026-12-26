'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('auth_users');

    if (!tableInfo.google_id) {
      await queryInterface.addColumn('auth_users', 'google_id', {
        type: Sequelize.STRING(255),
        allowNull: true,
        unique: true
      });
    }

    if (!tableInfo.oauth_provider) {
      await queryInterface.addColumn('auth_users', 'oauth_provider', {
        type: Sequelize.STRING(32),
        allowNull: true
      });
    }

    await queryInterface.changeColumn('auth_users', 'password_hash', {
      type: Sequelize.STRING(255),
      allowNull: true
    });
  },

  async down(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('auth_users');

    if (tableInfo.google_id) {
      await queryInterface.removeColumn('auth_users', 'google_id');
    }
    if (tableInfo.oauth_provider) {
      await queryInterface.removeColumn('auth_users', 'oauth_provider');
    }
    await queryInterface.changeColumn('auth_users', 'password_hash', {
      type: Sequelize.STRING(255),
      allowNull: false
    });
  }
};
