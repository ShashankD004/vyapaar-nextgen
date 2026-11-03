/**
 * Formats a standardized JSON success response.
 * @param {any} data
 * @param {string} [message]
 * @param {object} [meta]
 * @returns {object}
 */
export function formatSuccessResponse(data = null, message = 'Success', meta = {}) {
  return {
    success: true,
    message,
    data,
    ...(Object.keys(meta).length > 0 ? { meta } : {})
  };
}

/**
 * Strips sensitive fields (password_hash, raw tokens) from a user model/object.
 * @param {object} user
 * @returns {object}
 */
export function sanitizeUser(user) {
  if (!user) return null;
  const userObj = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  delete userObj.password_hash;
  delete userObj.passwordHash;
  return userObj;
}
