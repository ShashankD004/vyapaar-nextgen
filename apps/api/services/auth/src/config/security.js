/**
 * Security Constants and Validation Policies for Auth Service
 */

export const SECURITY_CONFIG = Object.freeze({
  SALT_ROUNDS: 12,
  PASSWORD_RULES: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    // At least 1 uppercase, 1 lowercase, 1 digit, 1 special character
    REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,128}$/,
    DESCRIPTION: 'Password must be 8-128 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character'
  },
  TOKEN_BYTES: 32, // 256 bits = 64 hex characters
  ACCOUNT_STATUS: {
    PENDING_VERIFICATION: 'pending_verification',
    ACTIVE: 'active',
    DISABLED: 'disabled',
    LOCKED: 'locked'
  }
});

