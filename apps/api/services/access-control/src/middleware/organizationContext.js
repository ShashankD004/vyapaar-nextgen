import { BadRequestError } from '@vyapaar/shared';

/**
 * Resolves the target organization context for RBAC evaluation.
 */
export function organizationContext(req, res, next) {
  const orgId =
    req.headers['x-organization-id'] ||
    req.params.organizationId ||
    req.params.id ||
    req.query.organizationId;

  if (!orgId) {
    return next(
      new BadRequestError(
        'Organization context is required. Provide x-organization-id header or path parameter.'
      )
    );
  }

  req.organizationId = String(orgId).trim();
  next();
}
