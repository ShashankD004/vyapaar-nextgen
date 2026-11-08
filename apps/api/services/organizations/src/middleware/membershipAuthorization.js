import { ForbiddenError } from '@vyapaar/shared';

/**
 * Enforces role-based authorization within the verified organization context.
 * Must be executed after organizationContext middleware.
 *
 * @param {string[]} allowedRoles - List of permitted roles (e.g. ['owner'], ['owner', 'admin'])
 */
export function requireRole(allowedRoles = ['owner', 'admin']) {
  return (req, res, next) => {
    if (!req.membership) {
      return next(new ForbiddenError('Membership context is required for role authorization'));
    }

    if (!allowedRoles.includes(req.membership.membership_role)) {
      return next(
        new ForbiddenError(
          `Insufficient permissions: Requires one of [${allowedRoles.join(', ')}], current role is '${req.membership.membership_role}'`
        )
      );
    }

    next();
  };
}

