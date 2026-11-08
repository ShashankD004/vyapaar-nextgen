import { organizationRepository } from '../repositories/organization.repository.js';
import { membershipRepository } from '../repositories/membership.repository.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '@vyapaar/shared';

/**
 * Middleware factory to enforce organization multi-tenant context.
 * Resolves organization ID, verifies existence, enforces suspension checks,
 * and validates active membership of req.user.
 *
 * @param {object} [options]
 * @param {boolean} [options.allowSuspended=false] - Whether suspended organizations are permitted (e.g. for reactivation)
 */
export function organizationContext(options = { allowSuspended: false }) {
  return async (req, res, next) => {
    try {
      const orgId = req.params.organizationId || req.params.id || req.headers['x-organization-id'];

      if (!orgId) {
        return next(new BadRequestError('Organization identifier is required'));
      }

      const organization = await organizationRepository.findById(orgId, { includeSettings: true });
      if (!organization) {
        return next(new NotFoundError('Organization not found'));
      }

      if (!req.user || !req.user.id) {
        return next(new ForbiddenError('Authenticated user context is missing'));
      }

      const membership = await membershipRepository.findByOrgAndUser(orgId, req.user.id);
      if (!membership || membership.membership_status !== 'active') {
        return next(new ForbiddenError('Access denied: You are not an active member of this organization'));
      }

      if (organization.status === 'suspended' && !options.allowSuspended) {
        return next(new ForbiddenError('Access denied: Organization is suspended'));
      }

      if (organization.status === 'archived') {
        return next(new ForbiddenError('Access denied: Organization has been archived'));
      }

      req.organization = organization;
      req.membership = membership;

      next();
    } catch (err) {
      next(err);
    }
  };
}

