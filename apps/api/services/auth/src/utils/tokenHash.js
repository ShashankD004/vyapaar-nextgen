import crypto from 'node:crypto';

/**
 * Generates a cryptographically secure random opaque token.
 * @param {number} [bytes=32]
 * @returns {string} Hex-encoded random string
 */
export function generateSecureToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Computes a SHA-256 hash of a plaintext token for safe database persistence.
 * Raw tokens are never stored in database tables.
 * @param {string} token
 * @returns {string} Hex-encoded SHA-256 hash
 */
export function hashToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token must be a non-empty string');
  }
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

/**
 * Performs a timing-safe equality check between two token hashes.
 * Protects against timing-attack token enumeration.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

