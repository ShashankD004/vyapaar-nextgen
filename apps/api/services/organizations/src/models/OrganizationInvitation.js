import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OrganizationInvitation extends Model {}

OrganizationInvitation.init(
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
    invited_email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        isEmail: true
      }
    },
    invited_by: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invitation_token_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true
    },
    proposed_membership_role: {
      type: DataTypes.ENUM('owner', 'admin', 'member'),
      defaultValue: 'member',
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'expired', 'revoked'),
      defaultValue: 'pending',
      allowNull: false
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    accepted_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'organization_invitations',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['organization_id', 'invited_email'],
        name: 'org_invites_org_email_idx'
      },
      {
        unique: true,
        fields: ['invitation_token_hash'],
        name: 'org_invites_token_hash_uq'
      }
    ]
  }
);

