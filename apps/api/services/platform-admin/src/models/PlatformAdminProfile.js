import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const PlatformAdminProfile = sequelize.define(
  'PlatformAdminProfile',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, unique: true, field: 'user_id' },
    email: { type: DataTypes.STRING(200), allowNull: false, unique: true },
    fullName: { type: DataTypes.STRING(150), allowNull: false, field: 'full_name' },
    platformRole: {
      type: DataTypes.ENUM(
        'PLATFORM_SUPER_ADMIN',
        'PLATFORM_ADMIN',
        'PLATFORM_OPERATIONS',
        'PLATFORM_SUPPORT',
        'PLATFORM_SECURITY_ADMIN',
        'PLATFORM_BILLING_ADMIN',
        'PLATFORM_AUDITOR',
        'PLATFORM_READ_ONLY'
      ),
      allowNull: false,
      field: 'platform_role'
    },
    status: { type: DataTypes.ENUM('ACTIVE', 'SUSPENDED', 'REVOKED'), allowNull: false, defaultValue: 'ACTIVE' },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' }
  },
  { tableName: 'platform_admin_profiles', timestamps: true, underscored: true }
);
