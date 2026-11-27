import { AppError } from '@vyapaar/shared';

export function organizationContext(req, _res, next) {
  const orgId = req.headers['x-organization-id'];
  if (!orgId || typeof orgId !== 'string') {
    return next(new AppError('x-organization-id header is required', 400, 'MISSING_ORGANIZATION_ID'));
  }
  req.organizationId = orgId.trim();
  return next();
}
