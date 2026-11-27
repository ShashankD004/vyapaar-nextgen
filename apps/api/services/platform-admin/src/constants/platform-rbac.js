export const PLATFORM_PERMISSIONS = [
  'platform.organizations.read',
  'platform.organizations.suspend',
  'platform.organizations.reactivate',
  'platform.subscriptions.read',
  'platform.subscriptions.manage',
  'platform.features.read',
  'platform.features.manage',
  'platform.configuration.read',
  'platform.configuration.manage',
  'platform.operations.read',
  'platform.support.create',
  'platform.support.manage',
  'platform.security.read',
  'platform.security.manage',
  'platform.audit.read',
  'platform.admins.manage',
  'platform.break_glass.request',
  'platform.break_glass.approve'
];

export const PLATFORM_ROLE_PERMISSIONS = {
  PLATFORM_SUPER_ADMIN: [...PLATFORM_PERMISSIONS],
  PLATFORM_ADMIN: [
    'platform.organizations.read',
    'platform.organizations.suspend',
    'platform.organizations.reactivate',
    'platform.subscriptions.read',
    'platform.features.read',
    'platform.features.manage',
    'platform.configuration.read',
    'platform.operations.read',
    'platform.support.create',
    'platform.support.manage',
    'platform.audit.read',
    'platform.break_glass.request',
    'platform.break_glass.approve'
  ],
  PLATFORM_OPERATIONS: [
    'platform.operations.read',
    'platform.features.read',
    'platform.configuration.read',
    'platform.organizations.read'
  ],
  PLATFORM_SUPPORT: [
    'platform.organizations.read',
    'platform.support.create',
    'platform.support.manage',
    'platform.break_glass.request',
    'platform.operations.read'
  ],
  PLATFORM_SECURITY_ADMIN: [
    'platform.security.read',
    'platform.security.manage',
    'platform.audit.read',
    'platform.organizations.read',
    'platform.organizations.suspend',
    'platform.break_glass.approve'
  ],
  PLATFORM_BILLING_ADMIN: [
    'platform.organizations.read',
    'platform.subscriptions.read',
    'platform.subscriptions.manage'
  ],
  PLATFORM_AUDITOR: [
    'platform.audit.read',
    'platform.organizations.read',
    'platform.security.read',
    'platform.operations.read'
  ],
  PLATFORM_READ_ONLY: [
    'platform.organizations.read',
    'platform.operations.read',
    'platform.features.read'
  ]
};

export const VALID_PLATFORM_ROLES = new Set(Object.keys(PLATFORM_ROLE_PERMISSIONS));

export function resolveEffectivePlatformPermissions(platformRoles = [], explicitPermissions = []) {
  const perms = new Set();
  for (const role of platformRoles) {
    const rolePerms = PLATFORM_ROLE_PERMISSIONS[role];
    if (rolePerms) {
      rolePerms.forEach((p) => perms.add(p));
    }
  }
  for (const p of explicitPermissions) {
    if (typeof p === 'string' && p.startsWith('platform.')) {
      perms.add(p);
    }
  }
  return perms;
}
