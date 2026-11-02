import { NotFoundError } from '@vyapaar/shared';

export function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Endpoint not found: ${req.method} ${req.originalUrl}`));
}

