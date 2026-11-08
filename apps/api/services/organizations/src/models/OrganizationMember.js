import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OrganizationMember extends Model {}

OrganizationMember.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'organizations',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    membership_status: {
      type: DataTypes.ENUM('active', 'invited', 'suspended', 'removed'),
      defaultValue: 'active',
      allowNull: false
    },
    membership_role: {
      type: DataTypes.ENUM('owner', 'admin', 'member'),
      defaultValue: 'member',
      allowNull: false
    },
    joined_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    invited_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'organization_members',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['organization_id', 'user_id'],
        name: 'org_members_org_user_uq'
      },
      {
        fields: ['user_id'],
        name: 'org_members_user_idx'
      },
      {
        fields: ['organization_id', 'membership_status'],
        name: 'org_members_status_idx'
      }
    ]
  }
);

