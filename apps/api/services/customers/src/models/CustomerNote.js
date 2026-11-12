import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerNote extends Model {}

CustomerNote.init(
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
    note: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'customer_notes',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['organization_id', 'customer_id'],
        name: 'notes_org_customer_idx'
      }
    ]
  }
);
