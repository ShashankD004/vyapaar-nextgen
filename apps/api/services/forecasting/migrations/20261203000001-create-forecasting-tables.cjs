'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('cashflow_forecast_runs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      organization_id: { type: Sequelize.UUID, allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'INR' },
      scenario: { type: Sequelize.ENUM('base', 'conservative', 'best_case'), allowNull: false, defaultValue: 'base' },
      expected_inflow: { type: Sequelize.DECIMAL(18, 2), allowNull: false },
      promised_amount: { type: Sequelize.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00' },
      confidence_level: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'LOW' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('cashflow_forecast_runs', ['organization_id', 'created_at'], {
      name: 'idx_forecast_org_created'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('cashflow_forecast_runs');
  }
};
