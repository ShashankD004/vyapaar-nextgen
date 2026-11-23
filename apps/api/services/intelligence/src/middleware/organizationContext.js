import { BadRequestError, ForbiddenError } from '@vyapaar/shared';
import { TenantStatusService } from '../services/tenant-status.service.js';

export async function organizationContext(req, res, next) {
  const orgId = req.headers['x-organization-id'] || req.user?.organizationId;
  if (!orgId) {
    return next(new BadRequestError('Missing X-Organization-Id header'));
  }

  // Check suspension status
  const isSuspended = await TenantStatusService.isSuspended(orgId);
  if (isSuspended) {
    return next(new ForbiddenError('Organization is suspended'));
  }

  req.organizationId = orgId;
  next();
}
