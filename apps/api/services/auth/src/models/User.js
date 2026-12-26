import { DataTypes, Model } from 'sequelize';
import bcrypt from 'bcryptjs';
import { sequelize } from '../config/database.js';
import { SECURITY_CONFIG } from '../config/security.js';

export class User extends Model {
  /**
   * Compares a candidate password with the stored bcrypt hash.
   * @param {string} candidatePassword
   * @returns {Promise<boolean>}
   */
  async comparePassword(candidatePassword) {
    if (!candidatePassword || !this.password_hash) return false;
    return bcrypt.compare(candidatePassword, this.password_hash);
  }

  /**
   * Ensures password_hash is never serialized into JSON output.
   */
  toJSON() {
    const values = { ...this.get() };
    delete values.password_hash;
    return values;
  }
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      set(val) {
        if (typeof val === 'string') {
          this.setDataValue('email', val.trim().toLowerCase());
        }
      },
      validate: {
        isEmail: true,
        notEmpty: true
      }
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    google_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true
    },
    oauth_provider: {
      type: DataTypes.STRING(32),
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM(
        SECURITY_CONFIG.ACCOUNT_STATUS.PENDING_VERIFICATION,
        SECURITY_CONFIG.ACCOUNT_STATUS.ACTIVE,
        SECURITY_CONFIG.ACCOUNT_STATUS.DISABLED,
        SECURITY_CONFIG.ACCOUNT_STATUS.LOCKED
      ),
      defaultValue: SECURITY_CONFIG.ACCOUNT_STATUS.PENDING_VERIFICATION,
      allowNull: false
    },
    email_verified_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    last_login_at: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'auth_users',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['email']
      },
      {
        fields: ['status']
      }
    ]
  }
);

