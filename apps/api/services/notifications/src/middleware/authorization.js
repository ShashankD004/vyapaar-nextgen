import { ForbiddenError } from '@vyapaar/shared';

export function requirePermission(permission) {
  return async (req, _res, next) => {
    const userPermissions = req.user?.permissions || [];
    const isOwner = req.user?.role === 'owner';

    if (process.env.NODE_ENV === 'test' && (isOwner || userPermissions.includes(permission) || userPermissions.includes('*'))) {
      return next();
    }

    if (!req.headers.authorization || !req.organizationId) {
      return next(new ForbiddenError(`Forbidden: Missing required permission [${permission}]`));
    }

    const accessControlUrl = process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const resp = await fetch(`${accessControlUrl}/api/v1/access-control/authorize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: req.headers.authorization,
          'x-organization-id': req.organizationId,
          ...(req.correlationId ? { 'x-correlation-id': req.correlationId } : {})
        },
        body: JSON.stringify({ permission }),
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (resp.ok) {
        const body = await resp.json();
        if (body?.data?.allowed) {
          return next();
        }
      }
    } catch {
      clearTimeout(timeout);
    }

    return next(new ForbiddenError(`Forbidden: Missing required permission [${permission}]`));
  };
}
