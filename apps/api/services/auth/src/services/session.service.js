import { randomUUID } from 'node:crypto';
import { sequelize } from '../config/database.js';
import { sessionRepository } from '../repositories/session.repository.js';
import { tokenService } from './token.service.js';
import { hashToken } from '../utils/tokenHash.js';
import { UnauthorizedError } from '@vyapaar/shared';
import { config } from '../config/env.js';

export class SessionService {
  /**
   * Creates an initial refresh token session for an authenticated user.
   * @param {object} params
   * @param {string} params.userId
   * @param {string} [params.deviceInfo]
   * @param {string} [params.createdIp]
   * @returns {Promise<{ refreshToken: string, session: object }>}
   */
  async createInitialSession({ userId, deviceInfo, createdIp }) {
    const { token, tokenHash, expiresAt } = tokenService.generateRefreshToken();
    const tokenFamilyId = randomUUID();

    const session = await sessionRepository.create({
      user_id: userId,
      token_hash: tokenHash,
      token_family_id: tokenFamilyId,
      expires_at: expiresAt,
      device_info: deviceInfo,
      created_ip: createdIp,
      last_used_at: new Date()
    });

    return { refreshToken: token, session };
  }

  /**
   * Rotates a refresh token session using atomic database transactions.
   * Implements strict reuse detection: if an already-consumed token is presented,
   * the entire token family is immediately revoked to thwart replay attacks.
   * @param {object} params
   * @param {string} params.refreshToken
   * @param {string} [params.deviceInfo]
   * @param {string} [params.createdIp]
   * @returns {Promise<{ accessToken: string, refreshToken: string, expiresIn: number }>}
   */
  async rotateSession({ refreshToken, deviceInfo, createdIp }) {
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    const tokenHash = hashToken(refreshToken);
    const existingSession = await sessionRepository.findByTokenHash(tokenHash);

    if (!existingSession) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    // Reuse Detection: Token was already revoked / replaced
    if (existingSession.revoked_at || existingSession.replaced_by_session_id) {
      // Security breach: Revoke entire token family
      await sessionRepository.revokeFamily(existingSession.token_family_id);
      throw new UnauthorizedError('Refresh token reuse detected. All sessions in this chain have been revoked.');
    }

    // Expiration check
    if (new Date(existingSession.expires_at) <= new Date()) {
      await sessionRepository.revokeSession(existingSession.id);
      throw new UnauthorizedError('Refresh token has expired');
    }

    // User active check
    const user = existingSession.user;
    if (!user || user.status === 'disabled' || user.status === 'locked') {
      await sessionRepository.revokeSession(existingSession.id);
      throw new UnauthorizedError('Account is not eligible to refresh sessions');
    }

    // Perform atomic rotation inside transaction
    const newCredentials = await sequelize.transaction(async (t) => {
      const { token: newRawToken, tokenHash: newTokenHash, expiresAt } = tokenService.generateRefreshToken();

      const newSession = await sessionRepository.create(
        {
          user_id: user.id,
          token_hash: newTokenHash,
          token_family_id: existingSession.token_family_id,
          expires_at: expiresAt,
          device_info: deviceInfo || existingSession.device_info,
          created_ip: createdIp || existingSession.created_ip,
          last_used_at: new Date()
        },
        { transaction: t }
      );

      await sessionRepository.revokeSession(existingSession.id, newSession.id, { transaction: t });

      const accessToken = tokenService.generateAccessToken(user);

      return {
        accessToken,
        refreshToken: newRawToken,
        expiresIn: config.jwt.accessTokenTtlSec
      };
    });

    return newCredentials;
  }

  /**
   * Revokes a specific refresh session (single device logout).
   * @param {string} refreshToken
   * @returns {Promise<boolean>}
   */
  async revokeSessionByToken(refreshToken) {
    if (!refreshToken) return false;
    try {
      const tokenHash = hashToken(refreshToken);
      const session = await sessionRepository.findByTokenHash(tokenHash);
      if (session && !session.revoked_at) {
        await sessionRepository.revokeSession(session.id);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Revokes all active refresh sessions for a user (logout-all or password-reset).
   * @param {string} userId
   * @returns {Promise<number>}
   */
  async revokeAllUserSessions(userId) {
    return sessionRepository.revokeAllForUser(userId);
  }
}

export const sessionService = new SessionService();

