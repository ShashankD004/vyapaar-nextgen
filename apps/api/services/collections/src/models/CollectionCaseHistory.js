import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CollectionCaseHistory extends Model {}

CollectionCaseHistory.init(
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
    collection_case_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    action: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    previous_state: {
      type: DataTypes.JSON,
      allowNull: true
    },
    new_state: {
      type: DataTypes.JSON,
      allowNull: false
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    performed_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    performed_by_name: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    sequelize,
    tableName: 'collection_case_history',
    underscored: true,
    timestamps: true,
    updatedAt: false
  }
);
