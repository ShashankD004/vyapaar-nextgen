import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ReconciliationActivity = sequelize.define(
  'ReconciliationActivity',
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
    session_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    statement_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    bank_transaction_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    match_id: {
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
      type: DataTypes.STRING(64),
      allowNull: true
    }
  },
  {
    tableName: 'reconciliation_activity',
    underscored: true,
    timestamps: true,
    updatedAt: false
  }
);
