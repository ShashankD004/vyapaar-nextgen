export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const code = err.errorCode || err.code || (status === 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');
  res.status(status).json({
    success: false,
    error: {
      code,
      message: err.message || 'Internal server error',
      ...(err.details ? { details: err.details } : {})
    }
  });
}
