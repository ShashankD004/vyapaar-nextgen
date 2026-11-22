import { BadRequestError, ForbiddenError } from '@vyapaar/shared';
import { TenantStatusService } from '../services/tenant-status.service.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function organizationContext(req, _res, next) {
  const orgIdHeader = req.headers['x-organization-id'];

  if (!orgIdHeader) {
    return next(new BadRequestError('Missing mandatory X-Organization-Id header'));
  }

  if (typeof orgIdHeader !== 'string' || !UUID_V4_REGEX.test(orgIdHeader)) {
    return next(new BadRequestError('Invalid X-Organization-Id format; must be a valid UUID v4'));
  }

  if (req.user && req.user.organizationId && req.user.organizationId !== orgIdHeader) {
    return next(
      new ForbiddenError('Cross-tenant violation: Token organization does not match header')
    );
  }

  const isActive = await TenantStatusService.checkOrganizationActive(orgIdHeader);
  if (!isActive) {
    return next(
      new ForbiddenError('Organization is suspended. Operations are blocked.')
    );
  }

  req.organizationId = orgIdHeader;
  return next();
}
