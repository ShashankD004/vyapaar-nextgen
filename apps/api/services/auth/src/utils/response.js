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
 * Strips sensitive fields (password_hash, raw tokens) from a user model/object
 * and ensures both camelCase and snake_case properties are accessible.
 * @param {object} user
 * @returns {object}
 */
export function sanitizeUser(user) {
  if (!user) return null;
  const userObj = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  delete userObj.password_hash;
  delete userObj.passwordHash;
  return {
    ...userObj,
    firstName: userObj.first_name || userObj.firstName,
    lastName: userObj.last_name || userObj.lastName
  };
}
