import { randomBytes, createHash } from 'node:crypto';

/**
 * Generates a cryptographically random hexadecimal token (32 bytes = 64 chars).
 * @param {number} [bytes=32]
 * @returns {string}
 */
export function generateSecureToken(bytes = 32) {
  return randomBytes(bytes).toString('hex');
}

/**
 * Computes a SHA-256 hash of the input token.
 * Raw tokens are never stored in databases or logged.
 * @param {string} token
 * @returns {string} Hexadecimal hash string
 */
export function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

