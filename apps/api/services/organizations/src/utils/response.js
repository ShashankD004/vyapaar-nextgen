/**
 * Formats a standardized JSON success response.
 * @param {any} data
 * @param {string} [message='Success']
 * @param {object} [meta={}]
 * @returns {object}
 */
export function formatSuccessResponse(data = null, message = 'Success', meta = {}) {
  return {
    success: true,
    message,
    data,
    ...(meta && Object.keys(meta).length > 0 ? { meta } : {})
  };
}

/**
 * Standard API response sender helper
 */
export function sendSuccess(res, data, statusCode = 200, message = 'Success', meta = {}) {
  return res.status(statusCode).json(formatSuccessResponse(data, message, meta));
}
