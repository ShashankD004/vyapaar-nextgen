import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductSkuSequence = sequelize.define(
  'ProductSkuSequence',
  {
    organization_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    prefix: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'PRD'
    },
    last_sequence: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'product_sku_sequences',
    underscored: true,
    timestamps: false
  }
);
