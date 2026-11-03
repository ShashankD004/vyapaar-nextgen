import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { User } from './User.js';

export class RefreshSession extends Model {
  /**
   * Returns true if this session has not expired and has not been revoked.
   * @returns {boolean}
   */
  isActive() {
    const now = new Date();
    return !this.revoked_at && new Date(this.expires_at) > now;
  }
}

RefreshSession.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: User,
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    token_hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true
    },
    token_family_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    replaced_by_session_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    last_used_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    device_info: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    created_ip: {
      type: DataTypes.STRING(45),
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'RefreshSession',
    tableName: 'auth_refresh_sessions',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['token_hash']
      },
      {
        fields: ['user_id']
      },
      {
        fields: ['token_family_id']
      },
      {
        fields: ['expires_at']
      }
    ]
  }
);

// Define Association
User.hasMany(RefreshSession, { foreignKey: 'user_id', as: 'refreshSessions' });
RefreshSession.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

