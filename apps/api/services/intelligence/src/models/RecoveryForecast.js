import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class RecoveryForecast extends Model {}

RecoveryForecast.init(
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
    forecast_period: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    forecast_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(10),
      defaultValue: 'INR',
      allowNull: false
    },
    actual_recovered: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    conservative_forecast: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    expected_forecast: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    optimistic_forecast: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    promised_amount: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    confidence_score: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 85.00,
      allowNull: false
    },
    factors: {
      type: DataTypes.JSON,
      allowNull: true
    },
    generated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize,
    tableName: 'recovery_forecasts',
    timestamps: true,
    underscored: true
  }
);
