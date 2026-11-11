import { BadRequestError } from '@vyapaar/shared';

/**
 * Resolves the target organization context for Customer operations.
 * Enforces multi-tenancy isolation.
 */
export function organizationContext(req, res, next) {
  const orgId =
    req.headers['x-organization-id'] ||
    req.params.organizationId ||
    req.query.organizationId;

  if (!orgId) {
    return next(
      new BadRequestError(
        'Organization context is required. Provide x-organization-id header.'
      )
    );
  }

  req.organizationId = String(orgId).trim();
  next();
}
