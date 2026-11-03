import { Op } from 'sequelize';
import { RefreshSession } from '../models/index.js';

export class SessionRepository {
  /**
   * Creates a new refresh token session.
   * @param {object} sessionData
   * @param {object} [options={}]
   * @returns {Promise<RefreshSession>}
   */
  async create(sessionData, options = {}) {
    return RefreshSession.create(sessionData, options);
  }

  /**
   * Finds a session by its token hash, eagerly loading the associated user.
   * @param {string} tokenHash
   * @param {object} [options={}]
   * @returns {Promise<RefreshSession|null>}
   */
  async findByTokenHash(tokenHash, options = {}) {
    if (!tokenHash) return null;
    return RefreshSession.findOne({
      where: { token_hash: tokenHash },
      include: ['user'],
      ...options
    });
  }

  /**
   * Revokes a single session, optionally linking the replacement session ID.
   * @param {string} id
   * @param {string} [replacedBySessionId=null]
   * @param {object} [options={}]
   * @returns {Promise<void>}
   */
  async revokeSession(id, replacedBySessionId = null, options = {}) {
    await RefreshSession.update(
      {
        revoked_at: new Date(),
        replaced_by_session_id: replacedBySessionId
      },
      {
        where: { id },
        ...options
      }
    );
  }

  /**
   * Revokes an entire token family (used when refresh token reuse is detected).
   * @param {string} tokenFamilyId
   * @param {object} [options={}]
   * @returns {Promise<number>} Number of affected sessions
   */
  async revokeFamily(tokenFamilyId, options = {}) {
    const [affectedCount] = await RefreshSession.update(
      { revoked_at: new Date() },
      {
        where: {
          token_family_id: tokenFamilyId,
          revoked_at: null
        },
        ...options
      }
    );
    return affectedCount;
  }

  /**
   * Revokes all active sessions for a user (logout-all or password-reset).
   * @param {string} userId
   * @param {object} [options={}]
   * @returns {Promise<number>}
   */
  async revokeAllForUser(userId, options = {}) {
    const [affectedCount] = await RefreshSession.update(
      { revoked_at: new Date() },
      {
        where: {
          user_id: userId,
          revoked_at: null
        },
        ...options
      }
    );
    return affectedCount;
  }

  /**
   * Finds all active sessions for a user.
   * @param {string} userId
   * @returns {Promise<RefreshSession[]>}
   */
  async findActiveByUserId(userId) {
    return RefreshSession.findAll({
      where: {
        user_id: userId,
        revoked_at: null,
        expires_at: {
          [Op.gt]: new Date()
        }
      }
    });
  }
}

export const sessionRepository = new SessionRepository();

