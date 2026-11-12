export function formatSuccessResponse(data = null, message = 'Success', meta = {}) {
  const response = {
    success: true,
    message,
    data
  };

  if (meta && Object.keys(meta).length > 0) {
    if (meta.pagination) {
      response.pagination = meta.pagination;
      response.meta = meta.pagination;
    } else {
      response.meta = meta;
    }
  }

  return response;
}

export function sendSuccess(res, data, statusCode = 200, message = 'Success', meta = {}) {
  return res.status(statusCode).json(formatSuccessResponse(data, message, meta));
}
