'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('products');

    if (!tableInfo.track_inventory) {
      await queryInterface.addColumn('products', 'track_inventory', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      });
    }

    if (!tableInfo.reorder_level) {
      await queryInterface.addColumn('products', 'reorder_level', {
        type: Sequelize.INTEGER,
        allowNull: true
      });
    }

    try {
      await queryInterface.addIndex('products', ['organization_id', 'track_inventory'], {
        name: 'idx_products_org_track_inventory'
      });
    } catch {
      // index may already exist
    }
  },

  async down(queryInterface) {
    const tableInfo = await queryInterface.describeTable('products');

    if (tableInfo.track_inventory) {
      await queryInterface.removeColumn('products', 'track_inventory');
    }

    if (tableInfo.reorder_level) {
      await queryInterface.removeColumn('products', 'reorder_level');
    }
  }
};
