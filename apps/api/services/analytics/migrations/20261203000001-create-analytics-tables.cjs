'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('analytics_metric_snapshots', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      period_key: { type: Sequelize.STRING(32), allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'INR' },
      billed_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00' },
      collected_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00' },
      outstanding_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('analytics_metric_snapshots', ['organization_id', 'period_key'], {
      name: 'idx_analytics_org_period'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('analytics_metric_snapshots');
  }
};
