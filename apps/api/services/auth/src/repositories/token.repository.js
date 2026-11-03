import { EmailVerificationToken, PasswordResetToken } from '../models/index.js';

export class TokenRepository {
  /**
   * Creates an email verification token record.
   * @param {object} tokenData
   * @param {object} [options={}]
   * @returns {Promise<EmailVerificationToken>}
   */
  async createEmailVerificationToken(tokenData, options = {}) {
    return EmailVerificationToken.create(tokenData, options);
  }

  /**
   * Finds an email verification token by its token hash.
   * @param {string} tokenHash
   * @param {object} [options={}]
   * @returns {Promise<EmailVerificationToken|null>}
   */
  async findEmailVerificationToken(tokenHash, options = {}) {
    if (!tokenHash) return null;
    return EmailVerificationToken.findOne({
      where: { token_hash: tokenHash },
      include: ['user'],
      ...options
    });
  }

  /**
   * Marks an email verification token as used.
   * @param {string} id
   * @param {object} [options={}]
   * @returns {Promise<void>}
   */
  async markEmailVerificationTokenUsed(id, options = {}) {
    await EmailVerificationToken.update(
      { used_at: new Date() },
      { where: { id }, ...options }
    );
  }

  /**
   * Creates a password reset token record.
   * @param {object} tokenData
   * @param {object} [options={}]
   * @returns {Promise<PasswordResetToken>}
   */
  async createPasswordResetToken(tokenData, options = {}) {
    return PasswordResetToken.create(tokenData, options);
  }

  /**
   * Finds a password reset token by its token hash.
   * @param {string} tokenHash
   * @param {object} [options={}]
   * @returns {Promise<PasswordResetToken|null>}
   */
  async findPasswordResetToken(tokenHash, options = {}) {
    if (!tokenHash) return null;
    return PasswordResetToken.findOne({
      where: { token_hash: tokenHash },
      include: ['user'],
      ...options
    });
  }

  /**
   * Marks a password reset token as used.
   * @param {string} id
   * @param {object} [options={}]
   * @returns {Promise<void>}
   */
  async markPasswordResetTokenUsed(id, options = {}) {
    await PasswordResetToken.update(
      { used_at: new Date() },
      { where: { id }, ...options }
    );
  }
}

export const tokenRepository = new TokenRepository();

