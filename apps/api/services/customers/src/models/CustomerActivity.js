import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerActivity extends Model {}

CustomerActivity.init(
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
    actor_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    activity_type: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {}
    },
    correlation_id: {
      type: DataTypes.STRING(100),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'customer_activity',
    timestamps: true,
    updatedAt: false, // append-only timeline
    underscored: true,
    indexes: [
      {
        fields: ['organization_id', 'customer_id', 'created_at'],
        name: 'activity_org_customer_created_idx'
      }
    ]
  }
);
