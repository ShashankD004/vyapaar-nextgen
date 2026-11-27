import { AppError } from '@vyapaar/shared';
import { resolveEffectivePlatformPermissions } from '../constants/platform-rbac.js';

export function requirePlatformPermission(permission) {
  return (req, _res, next) => {
    const platformRoles = req.user?.platformRoles || [];
    const explicitPerms = req.user?.permissions || [];

    // Reject callers who have zero platform roles and zero explicit platform.* permissions
    const hasExplicitPlatformPerm = explicitPerms.some((p) => typeof p === 'string' && p.startsWith('platform.'));
    if (platformRoles.length === 0 && !hasExplicitPlatformPerm) {
      return next(
        new AppError(
          'Platform administrator identity required; tenant roles cannot access platform administration',
          403,
          'PLATFORM_ACCESS_REQUIRED'
        )
      );
    }

    const effective = resolveEffectivePlatformPermissions(platformRoles, explicitPerms);
    if (!effective.has(permission)) {
      return next(new AppError(`Missing platform permission: ${permission}`, 403, 'FORBIDDEN'));
    }
    return next();
  };
}
