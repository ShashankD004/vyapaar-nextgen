import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CommunicationActivity extends Model {}

CommunicationActivity.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    communication_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    activity_type: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    actor_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    correlation_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'communication_activities',
    underscored: true,
    timestamps: false
  }
);
