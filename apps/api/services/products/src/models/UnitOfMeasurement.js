import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const UnitOfMeasurement = sequelize.define(
  'UnitOfMeasurement',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    code: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    is_system: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    status: {
      type: DataTypes.ENUM('active', 'archived'),
      allowNull: false,
      defaultValue: 'active'
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'units_of_measurement',
    underscored: true,
    timestamps: true
  }
);
