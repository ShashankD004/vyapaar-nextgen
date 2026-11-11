import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CustomerTag extends Model {}

CustomerTag.init(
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
    tag_name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'customer_tags',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['organization_id', 'tag_name'],
        name: 'tags_org_name_unique_idx'
      }
    ]
  }
);
