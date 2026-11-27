import { AppError } from '@vyapaar/shared';

export function requirePermission(permission) {
  return (req, _res, next) => {
    const perms = req.user?.permissions || [];
    const roles = req.user?.roles || [];
    if (perms.includes('*') || perms.includes(permission) || roles.includes('business_owner')) {
      return next();
    }
    return next(new AppError(`Missing permission: ${permission}`, 403, 'FORBIDDEN'));
  };
}
