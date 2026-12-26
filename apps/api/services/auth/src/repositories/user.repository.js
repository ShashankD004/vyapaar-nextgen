import { User } from '../models/index.js';

export class UserRepository {
  /**
   * Creates a new user record.
   * @param {object} userData
   * @param {object} [options={}]
   * @returns {Promise<User>}
   */
  async create(userData, options = {}) {
    return User.create(userData, options);
  }

  /**
   * Finds a user by email (case-insensitive).
   * @param {string} email
   * @returns {Promise<User|null>}
   */
  async findByEmail(email) {
    if (!email) return null;
    return User.findOne({
      where: {
        email: email.trim().toLowerCase()
      }
    });
  }

  /**
   * Finds a user by ID.
   * @param {string} id
   * @returns {Promise<User|null>}
   */
  async findById(id) {
    if (!id) return null;
    return User.findByPk(id);
  }

  /**
   * Finds a user by Google subject ID.
   * @param {string} googleId
   * @returns {Promise<User|null>}
   */
  async findByGoogleId(googleId) {
    if (!googleId) return null;
    return User.findOne({ where: { google_id: googleId } });
  }

  /**
   * Updates user record by ID.
   * @param {string} id
   * @param {object} updateData
   * @param {object} [options={}]
   * @returns {Promise<User|null>}
   */
  async update(id, updateData, options = {}) {
    const user = await this.findById(id);
    if (!user) return null;
    return user.update(updateData, options);
  }

  /**
   * Updates user's last login timestamp.
   * @param {string} id
   * @param {Date} [timestamp=new Date()]
   * @returns {Promise<void>}
   */
  async updateLastLogin(id, timestamp = new Date()) {
    await User.update(
      { last_login_at: timestamp },
      { where: { id } }
    );
  }

  /**
   * Activates user and sets email_verified_at.
   * @param {string} id
   * @param {Date} [verifiedAt=new Date()]
   * @param {object} [options={}]
   * @returns {Promise<User>}
   */
  async activateUserEmail(id, verifiedAt = new Date(), options = {}) {
    const user = await this.findById(id);
    if (!user) return null;
    return user.update(
      {
        status: 'active',
        email_verified_at: verifiedAt
      },
      options
    );
  }

  /**
   * Updates user password hash.
   * @param {string} id
   * @param {string} passwordHash
   * @param {object} [options={}]
   * @returns {Promise<User>}
   */
  async updatePasswordHash(id, passwordHash, options = {}) {
    const user = await this.findById(id);
    if (!user) return null;
    return user.update({ password_hash: passwordHash }, options);
  }
}

export const userRepository = new UserRepository();

