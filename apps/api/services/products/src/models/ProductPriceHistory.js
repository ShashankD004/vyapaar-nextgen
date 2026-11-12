import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductPriceHistory = sequelize.define(
  'ProductPriceHistory',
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
    product_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    previous_selling_price: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true
    },
    new_selling_price: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false
    },
    previous_purchase_cost: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true
    },
    new_purchase_cost: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: true
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: 'INR'
    },
    change_reason: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    changed_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    changed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'product_price_history',
    underscored: true,
    timestamps: true
  }
);
