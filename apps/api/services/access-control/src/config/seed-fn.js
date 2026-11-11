import { Permission, Role, RolePermission } from '../models/index.js';
import { PERMISSION_CATALOGUE } from '../constants/permissions.js';
import { SYSTEM_ROLES } from '../constants/system-roles.js';

/**
 * Idempotently seeds permissions and system role templates.
 * Fully compatible with both PostgreSQL and SQLite in-memory dialects.
 */
export async function seedPermissionsAndRoles() {
  const permissionMap = new Map();

  for (const p of PERMISSION_CATALOGUE) {
    const [perm] = await Permission.findOrCreate({
      where: { permission_key: p.permission_key },
      defaults: {
        permission_key: p.permission_key,
        module: p.module,
        action: p.action,
        description: p.description,
        resource_type: p.resource_type,
        is_system: true
      }
    });
    permissionMap.set(p.permission_key, perm.id);
  }

  for (const r of SYSTEM_ROLES) {
    const [role] = await Role.findOrCreate({
      where: { organization_id: null, role_key: r.role_key },
      defaults: {
        organization_id: null,
        role_key: r.role_key,
        display_name: r.display_name,
        description: r.description,
        is_system: true,
        is_default: Boolean(r.is_default),
        is_protected: Boolean(r.is_protected),
        status: 'active'
      }
    });

    for (const permKey of r.permissions) {
      const permId = permissionMap.get(permKey);
      if (permId) {
        await RolePermission.findOrCreate({
          where: { role_id: role.id, permission_id: permId },
          defaults: { role_id: role.id, permission_id: permId }
        });
      }
    }
  }
}
