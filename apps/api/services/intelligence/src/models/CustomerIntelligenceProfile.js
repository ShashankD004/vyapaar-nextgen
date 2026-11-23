import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerIntelligenceProfile extends Model {}

CustomerIntelligenceProfile.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    risk_score: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
    },
    risk_band: {
      type: DataTypes.STRING(30),
      defaultValue: 'low',
      allowNull: false
    },
    payment_delay_avg_days: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    on_time_payment_rate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 100.00,
      allowNull: false
    },
    promise_fulfillment_rate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 100.00,
      allowNull: false
    },
    dispute_frequency_rate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    total_invoiced: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    total_collected: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    outstanding_balance: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(10),
      defaultValue: 'INR',
      allowNull: false
    },
    calculated_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'customer_intelligence_profiles',
    timestamps: true,
    underscored: true
  }
);
