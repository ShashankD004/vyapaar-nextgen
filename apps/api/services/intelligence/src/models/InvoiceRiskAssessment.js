import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class InvoiceRiskAssessment extends Model {}

InvoiceRiskAssessment.init(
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
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invoice_number: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    currency: {
      type: DataTypes.STRING(10),
      defaultValue: 'INR',
      allowNull: false
    },
    amount_outstanding: {
      type: DataTypes.DECIMAL(18, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    risk_score: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    risk_band: {
      type: DataTypes.STRING(30),
      allowNull: false
    },
    factor_scores: {
      type: DataTypes.JSON,
      allowNull: false
    },
    recommendation_summary: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    assessed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize,
    tableName: 'invoice_risk_assessments',
    timestamps: true,
    underscored: true
  }
);
