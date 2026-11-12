export function sendSuccess(res, data, statusCode = 200, meta = {}) {
  const response = {
    success: true,
    data
  };

  if (Object.keys(meta).length > 0) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
}

export function sendCreated(res, data, meta = {}) {
  return sendSuccess(res, data, 201, meta);
}

export function sendPaginated(res, { items, pagination }, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data: items,
    meta: {
      pagination
    }
  });
}
