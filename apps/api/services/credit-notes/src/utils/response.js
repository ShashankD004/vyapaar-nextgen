export function sendSuccess(res, data, statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    data
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendCreated(res, data, meta = undefined) {
  return sendSuccess(res, data, 201, meta);
}

export function sendPaginated(res, result) {
  return res.status(200).json({
    success: true,
    data: result.items,
    meta: {
      pagination: result.pagination
    }
  });
}
