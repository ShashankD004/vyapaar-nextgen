import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerTagAssignment extends Model {}

CustomerTagAssignment.init(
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
    tag_id: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'customer_tag_assignments',
    timestamps: true,
    updatedAt: false, // only created_at needed
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['organization_id', 'customer_id', 'tag_id'],
        name: 'tag_assign_org_customer_tag_unique_idx'
      }
    ]
  }
);
