import { Sequelize, DataTypes } from 'sequelize';

const isTest = process.env.NODE_ENV === 'test';
export const sequelize = isTest
  ? new Sequelize('sqlite::memory:', { logging: false })
  : new Sequelize(process.env.MYSQL_DATABASE || 'vyapaar_nextgen', process.env.MYSQL_USER || 'root', process.env.MYSQL_PASSWORD || '', {
      host: process.env.MYSQL_HOST || 'localhost',
      port: Number(process.env.MYSQL_PORT || 3306),
      dialect: 'mysql',
      logging: false
    });

export const CashflowForecastRun = sequelize.define(
  'CashflowForecastRun',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
    scenario: { type: DataTypes.ENUM('base', 'conservative', 'best_case'), allowNull: false, defaultValue: 'base' },
    expectedInflow: { type: DataTypes.DECIMAL(18, 2), allowNull: false, field: 'expected_inflow' },
    promisedAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00', field: 'promised_amount' },
    confidenceLevel: { type: DataTypes.STRING(24), allowNull: false, defaultValue: 'LOW', field: 'confidence_level' }
  },
  { tableName: 'cashflow_forecast_runs', timestamps: true, underscored: true }
);
