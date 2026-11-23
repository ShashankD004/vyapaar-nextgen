import { ForbiddenError } from '@vyapaar/shared';

export function requirePermission(permission) {
  return (req, res, next) => {
    const userPermissions = req.user?.permissions || [];
    const isOwner = req.user?.role === 'owner';

    if (isOwner || userPermissions.includes(permission) || userPermissions.includes('*')) {
      return next();
    }

    return next(new ForbiddenError(`Forbidden: Missing required permission [${permission}]`));
  };
}
