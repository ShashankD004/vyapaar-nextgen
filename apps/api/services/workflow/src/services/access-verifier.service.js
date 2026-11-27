import { env } from '../config/env.js';

let customVerifier = null;

export function setAccessVerifierForTest(fn) {
  customVerifier = fn;
}

export async function verifyActorAccess({
  organizationId,
  userId,
  authHeader,
  requiredPermission,
  assignedRole
}) {
  if (customVerifier) {
    return customVerifier({ organizationId, userId, requiredPermission, assignedRole });
  }

  if (!authHeader) {
    return { allowed: false, reason: 'Missing authorization token for decision-time verification' };
  }

  try {
    const res = await fetch(`${env.accessControlServiceUrl}/api/v1/access-control/me/effective-access`, {
      headers: {
        Authorization: authHeader,
        'x-organization-id': organizationId
      }
    });

    if (!res.ok) {
      return { allowed: false, reason: `Access Control rejected actor (${res.status})` };
    }

    const body = await res.json();
    const data = body?.data || {};
    const permissions = new Set(data.permissions || []);
    const roles = new Set((data.roles || []).map((r) => r.code || r.name || r));

    if (data.isActiveMember === false) {
      return { allowed: false, reason: 'User membership in organization is no longer active' };
    }

    if (requiredPermission && !permissions.has(requiredPermission) && !permissions.has('*')) {
      return { allowed: false, reason: `Missing required permission: ${requiredPermission}` };
    }

    if (assignedRole && roles.size > 0 && !roles.has(assignedRole) && !roles.has('business_owner')) {
      return { allowed: false, reason: `Actor does not hold required role: ${assignedRole}` };
    }

    return { allowed: true };
  } catch (err) {
    return { allowed: false, reason: `Access verification unavailable: ${err.message}` };
  }
}
