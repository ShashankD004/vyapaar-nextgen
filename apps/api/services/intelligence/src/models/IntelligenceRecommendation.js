import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class IntelligenceRecommendation extends Model {}

IntelligenceRecommendation.init(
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
    target_type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    target_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    recommendation_type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    priority: {
      type: DataTypes.STRING(20),
      defaultValue: 'medium',
      allowNull: false
    },
    rationale: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    suggested_action: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(30),
      defaultValue: 'pending',
      allowNull: false
    },
    acted_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    acted_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'intelligence_recommendations',
    timestamps: true,
    underscored: true
  }
);
