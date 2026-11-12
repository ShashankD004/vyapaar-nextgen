'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('invoice_number_sequences');

    if (!tableInfo.numbering_format) {
      await queryInterface.addColumn('invoice_number_sequences', 'numbering_format', {
        type: Sequelize.STRING(64),
        allowNull: false,
        defaultValue: '{PREFIX}-{SEQ}'
      });
    }

    if (!tableInfo.padding_length) {
      await queryInterface.addColumn('invoice_number_sequences', 'padding_length', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 6
      });
    }

    if (!tableInfo.reset_policy) {
      await queryInterface.addColumn('invoice_number_sequences', 'reset_policy', {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: 'never'
      });
    }

    if (!tableInfo.financial_year) {
      await queryInterface.addColumn('invoice_number_sequences', 'financial_year', {
        type: Sequelize.STRING(16),
        allowNull: true
      });
    }

    if (!tableInfo.last_reset_period) {
      await queryInterface.addColumn('invoice_number_sequences', 'last_reset_period', {
        type: Sequelize.STRING(24),
        allowNull: true
      });
    }
  },

  async down(queryInterface) {
    const tableInfo = await queryInterface.describeTable('invoice_number_sequences');
    if (tableInfo.last_reset_period) {
      await queryInterface.removeColumn('invoice_number_sequences', 'last_reset_period');
    }
    if (tableInfo.financial_year) {
      await queryInterface.removeColumn('invoice_number_sequences', 'financial_year');
    }
    if (tableInfo.reset_policy) {
      await queryInterface.removeColumn('invoice_number_sequences', 'reset_policy');
    }
    if (tableInfo.padding_length) {
      await queryInterface.removeColumn('invoice_number_sequences', 'padding_length');
    }
    if (tableInfo.numbering_format) {
      await queryInterface.removeColumn('invoice_number_sequences', 'numbering_format');
    }
  }
};
