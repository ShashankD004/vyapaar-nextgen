import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerCodeSequence extends Model {}

CustomerCodeSequence.init(
  {
    organization_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    prefix: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'CUS-'
    },
    next_val: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    }
  },
  {
    sequelize,
    tableName: 'customer_code_sequences',
    timestamps: true,
    underscored: true
  }
);
