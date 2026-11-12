import { BadRequestError, ForbiddenError, uuidSchema } from '@vyapaar/shared';
import { tenantStatusService } from '../services/tenant-status.service.js';

/**
 * Resolves and validates the target organization context for Customer operations.
 * Never trusts organization_id / organizationId from request body.
 * Enforces multi-tenancy isolation and suspended organization/member checks.
 */
export async function organizationContext(req, res, next) {
  try {
    const rawOrgId =
      req.user?.organizationId ||
      req.headers['x-organization-id'] ||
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

    // Check organization suspension status from distributed tenant status cache
    if (await tenantStatusService.isOrganizationSuspended(orgId)) {
      return next(new ForbiddenError('Access denied: Organization is suspended'));
    }

    // Check member suspension / removal status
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
