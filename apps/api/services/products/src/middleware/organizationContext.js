import { BadRequestError, ForbiddenError, uuidSchema } from '@vyapaar/shared';
import { tenantStatusService } from '../services/tenant-status.service.js';

/**
 * Resolves and validates the target organization context for Product operations.
 * Never trusts organization_id / organizationId from request body.
 * Rejects mismatched spoofed headers when JWT explicitly carries an organizationId.
 */
export async function organizationContext(req, res, next) {
  try {
    const headerOrgId = req.headers['x-organization-id']
      ? String(req.headers['x-organization-id']).trim()
      : null;

    if (req.user?.organizationId && headerOrgId && req.user.organizationId !== headerOrgId) {
      return next(
        new ForbiddenError('Access denied: Token organization does not match requested organization')
      );
    }

    const rawOrgId =
      req.user?.organizationId ||
      headerOrgId ||
      req.params.organizationId ||
      req.query.organizationId;

    if (!rawOrgId) {
      return next(
        new BadRequestError(
          'Organization context is required. Provide x-organization-id header.'
        )
      );
    }

    const orgId = String(rawOrgId).trim();
    const parsed = uuidSchema.safeParse(orgId);
    if (!parsed.success) {
      return next(new BadRequestError('Invalid organization ID format'));
    }

    if (await tenantStatusService.isOrganizationSuspended(orgId)) {
      return next(new ForbiddenError('Access denied: Organization is suspended'));
    }

    if (req.user?.id) {
      const blockedStatus = await tenantStatusService.getBlockedMemberStatus(orgId, req.user.id);
      if (blockedStatus) {
        return next(
          new ForbiddenError(`Access denied: Organization membership is ${blockedStatus}`)
        );
      }
    }

    req.organizationId = orgId;
    next();
  } catch (err) {
    next(err);
  }
}
