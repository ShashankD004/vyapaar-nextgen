import bcrypt from 'bcryptjs';
import { SECURITY_CONFIG } from '../config/security.js';
import { ValidationError } from '@vyapaar/shared';

export class PasswordService {
  /**
   * Hashes a plaintext password using bcrypt with salt rounds.
   * @param {string} password
   * @returns {Promise<string>}
   */
  async hashPassword(password) {
    if (!password || typeof password !== 'string') {
      throw new ValidationError('Password must be a non-empty string');
    }
    this.validatePasswordStrength(password);
    return bcrypt.hash(password, SECURITY_CONFIG.SALT_ROUNDS);
  }

  /**
   * Securely compares candidate password with a stored bcrypt hash.
   * @param {string} candidatePassword
   * @param {string} storedHash
   * @returns {Promise<boolean>}
   */
  async comparePassword(candidatePassword, storedHash) {
    if (!candidatePassword || !storedHash) return false;
    return bcrypt.compare(candidatePassword, storedHash);
  }

  /**
   * Validates password strength against policy rules.
   * @param {string} password
   * @throws {ValidationError}
   */
  validatePasswordStrength(password) {
    if (
      !password ||
      password.length < SECURITY_CONFIG.PASSWORD_RULES.MIN_LENGTH ||
      password.length > SECURITY_CONFIG.PASSWORD_RULES.MAX_LENGTH ||
      !SECURITY_CONFIG.PASSWORD_RULES.REGEX.test(password)
    ) {
      throw new ValidationError('Password does not meet complexity requirements', [
        {
          field: 'password',
          message: SECURITY_CONFIG.PASSWORD_RULES.DESCRIPTION
        }
      ]);
    }
  }
}

export const passwordService = new PasswordService();

