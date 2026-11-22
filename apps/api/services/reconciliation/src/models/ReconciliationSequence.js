import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ReconciliationSequence = sequelize.define(
  'ReconciliationSequence',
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
    prefix: {
      type: DataTypes.STRING(32),
      allowNull: false
    },
    next_val: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    }
  },
  {
    tableName: 'reconciliation_sequences',
    underscored: true,
    timestamps: true
  }
);
