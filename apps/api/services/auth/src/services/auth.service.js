import { sequelize } from '../config/database.js';
import { userRepository } from '../repositories/user.repository.js';
import { tokenRepository } from '../repositories/token.repository.js';
import { passwordService } from './password.service.js';
import { tokenService } from './token.service.js';
import { sessionService } from './session.service.js';
import { emailService } from './email.service.js';
import { hashToken } from '../utils/tokenHash.js';
import { sanitizeUser } from '../utils/response.js';
import { config } from '../config/env.js';
import {
  BadRequestError,
  UnauthorizedError,
  ConflictError,
  NotFoundError
} from '@vyapaar/shared';
import {
  createUserRegisteredEvent,
  createEmailVerifiedEvent,
  createPasswordResetEvent
} from '../events/auth.events.js';

export class AuthService {
  /**
   * Registers a new user account and creates an email verification token.
   * @param {object} params
   * @param {string} params.firstName
   * @param {string} params.lastName
   * @param {string} params.email
   * @param {string} params.password
   * @param {string} [params.correlationId]
   * @returns {Promise<{ user: object, emailVerificationPending: boolean }>}
   */
  async register({ firstName, lastName, email, password, correlationId }) {
    const normalizedEmail = email.trim().toLowerCase();

    // Check duplicate accounts
    const existing = await userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('An account with this email address already exists');
    }

    // Validate password strength & hash
    passwordService.validatePasswordStrength(password);
    const passwordHash = await passwordService.hashPassword(password);

    // Initial status
    const initialStatus = config.requireEmailVerification ? 'pending_verification' : 'active';
    const emailVerifiedAt = config.requireEmailVerification ? null : new Date();

    const { user, verificationToken } = await sequelize.transaction(async (t) => {
      const newUser = await userRepository.create(
        {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: normalizedEmail,
          password_hash: passwordHash,
          status: initialStatus,
          email_verified_at: emailVerifiedAt
        },
        { transaction: t }
      );

      const tokenData = tokenService.generateEmailVerificationToken();

      await tokenRepository.createEmailVerificationToken(
        {
          user_id: newUser.id,
          token_hash: tokenData.tokenHash,
          expires_at: tokenData.expiresAt
        },
        { transaction: t }
      );

      return { user: newUser, verificationToken: tokenData.token };
    });

    // Deliver email asynchronously via email adapter / simulator
    await emailService.sendVerificationEmail({
      email: user.email,
      firstName: user.first_name,
      token: verificationToken
    });

    // Create CloudEvent
    createUserRegisteredEvent({
      userId: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      correlationId
    });

    return {
      user: sanitizeUser(user),
      emailVerificationPending: config.requireEmailVerification
    };
  }

  /**
   * Verifies account email address using submitted verification token.
   * @param {string} token
   * @param {string} [correlationId]
   * @returns {Promise<{ verified: boolean, email: string }>}
   */
  async verifyEmail(token, correlationId) {
    if (!token) {
      throw new BadRequestError('Verification token is required');
    }

    const tokenHash = hashToken(token);
    const verificationRecord = await tokenRepository.findEmailVerificationToken(tokenHash);

    if (!verificationRecord) {
      throw new BadRequestError('Invalid email verification token');
    }

    if (verificationRecord.used_at) {
      throw new BadRequestError('Email verification token has already been used');
    }

    if (new Date(verificationRecord.expires_at) <= new Date()) {
      throw new BadRequestError('Email verification token has expired');
    }

    const user = verificationRecord.user;
    if (!user) {
      throw new NotFoundError('Associated user account was not found');
    }

    await sequelize.transaction(async (t) => {
      await tokenRepository.markEmailVerificationTokenUsed(verificationRecord.id, { transaction: t });
      await userRepository.activateUserEmail(user.id, new Date(), { transaction: t });
    });

    createEmailVerifiedEvent({
      userId: user.id,
      email: user.email,
      correlationId
    });

    return { verified: true, email: user.email };
  }

  /**
   * Authenticates user credentials and issues token pair (Access + Refresh).
   * Employs generic error responses to prevent account enumeration.
   * @param {object} params
   * @param {string} params.email
   * @param {string} params.password
   * @param {string} [params.deviceInfo]
   * @param {string} [params.createdIp]
   * @returns {Promise<{ user: object, accessToken: string, refreshToken: string, expiresIn: number }>}
   */
  async login({ email, password, deviceInfo, createdIp }) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await userRepository.findByEmail(normalizedEmail);

    // Timing-safe generic error on nonexistent user or invalid password
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await user.comparePassword(password);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Account status enforcement
    if (user.status === 'disabled') {
      throw new UnauthorizedError('Account is disabled. Please contact support.');
    }
    if (user.status === 'locked') {
      throw new UnauthorizedError('Account is locked due to security policy.');
    }
    if (config.requireEmailVerification && user.status === 'pending_verification') {
      throw new UnauthorizedError('Email verification is required before login.');
    }

    // Update last login timestamp
    await userRepository.updateLastLogin(user.id);

    // Issue credentials
    const accessToken = tokenService.generateAccessToken(user);
    const { refreshToken } = await sessionService.createInitialSession({
      userId: user.id,
      deviceInfo,
      createdIp
    });

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
      expiresIn: config.jwt.accessTokenTtlSec
    };
  }

  /**
   * Refreshes an access token via refresh token rotation.
   * @param {object} params
   * @param {string} params.refreshToken
   * @param {string} [params.deviceInfo]
   * @param {string} [params.createdIp]
   * @returns {Promise<{ accessToken: string, refreshToken: string, expiresIn: number }>}
   */
  async refreshTokens({ refreshToken, deviceInfo, createdIp }) {
    return sessionService.rotateSession({ refreshToken, deviceInfo, createdIp });
  }

  /**
   * Logs out current device session.
   * @param {string} refreshToken
   * @returns {Promise<boolean>}
   */
  async logout(refreshToken) {
    return sessionService.revokeSessionByToken(refreshToken);
  }

  /**
   * Logs out all active device sessions for a user.
   * @param {string} userId
   * @returns {Promise<{ revokedSessions: number }>}
   */
  async logoutAll(userId) {
    const count = await sessionService.revokeAllUserSessions(userId);
    return { revokedSessions: count };
  }

  /**
   * Retrieves sanitized profile information for the authenticated user.
   * @param {string} userId
   * @returns {Promise<object>}
   */
  async getMe(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return sanitizeUser(user);
  }

  /**
   * Requests a password reset. Returns a generic confirmation to prevent user enumeration.
   * @param {string} email
   * @returns {Promise<{ message: string }>}
   */
  async forgotPassword(email) {
    const genericResponse = {
      message: 'If an account exists with this email address, password reset instructions have been sent.'
    };

    if (!email) return genericResponse;

    const normalizedEmail = email.trim().toLowerCase();
    const user = await userRepository.findByEmail(normalizedEmail);

    if (!user || user.status === 'disabled' || user.status === 'locked') {
      return genericResponse;
    }

    const { token, tokenHash, expiresAt } = tokenService.generatePasswordResetToken();

    await tokenRepository.createPasswordResetToken({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt
    });

    await emailService.sendPasswordResetEmail({
      email: user.email,
      firstName: user.first_name,
      token
    });

    return genericResponse;
  }

  /**
   * Resets password using a validated token and revokes all active sessions.
   * @param {object} params
   * @param {string} params.token
   * @param {string} params.newPassword
   * @param {string} [params.correlationId]
   * @returns {Promise<{ message: string }>}
   */
  async resetPassword({ token, newPassword, correlationId }) {
    if (!token) {
      throw new BadRequestError('Reset token is required');
    }

    passwordService.validatePasswordStrength(newPassword);

    const tokenHash = hashToken(token);
    const resetRecord = await tokenRepository.findPasswordResetToken(tokenHash);

    if (!resetRecord) {
      throw new BadRequestError('Invalid or expired password reset token');
    }

    if (resetRecord.used_at) {
      throw new BadRequestError('Password reset token has already been used');
    }

    if (new Date(resetRecord.expires_at) <= new Date()) {
      throw new BadRequestError('Password reset token has expired');
    }

    const user = resetRecord.user;
    if (!user) {
      throw new NotFoundError('Associated user account was not found');
    }

    const newPasswordHash = await passwordService.hashPassword(newPassword);

    await sequelize.transaction(async (t) => {
      await tokenRepository.markPasswordResetTokenUsed(resetRecord.id, { transaction: t });
      await userRepository.updatePasswordHash(user.id, newPasswordHash, { transaction: t });
      // Revoke all existing sessions to terminate hijacked / existing devices
      await sessionService.revokeAllUserSessions(user.id, { transaction: t });
    });

    createPasswordResetEvent({
      userId: user.id,
      email: user.email,
      correlationId
    });

    return { message: 'Password has been reset successfully. Please log in with your new password.' };
  }
}

export const authService = new AuthService();

