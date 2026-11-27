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

export const AnalyticsMetricSnapshot = sequelize.define(
  'AnalyticsMetricSnapshot',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false, field: 'organization_id' },
    periodKey: { type: DataTypes.STRING(32), allowNull: false, field: 'period_key' },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
    billedAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00', field: 'billed_amount' },
    collectedAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00', field: 'collected_amount' },
    outstandingAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: '0.00', field: 'outstanding_amount' }
  },
  { tableName: 'analytics_metric_snapshots', timestamps: true, underscored: true }
);
