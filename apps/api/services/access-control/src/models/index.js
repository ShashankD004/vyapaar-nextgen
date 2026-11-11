import { sequelize } from '../config/database.js';
import { Permission } from './Permission.js';
import { Role } from './Role.js';
import { RolePermission } from './RolePermission.js';
import { UserRoleAssignment } from './UserRoleAssignment.js';
import { OutboxEvent } from './OutboxEvent.js';

// Many-to-Many: Role <-> Permission
Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: 'role_id',
  otherKey: 'permission_id',
  as: 'permissions'
});

Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: 'permission_id',
  otherKey: 'role_id',
  as: 'roles'
});

// Explicit junction associations for direct queries
Role.hasMany(RolePermission, {
  foreignKey: 'role_id',
  as: 'rolePermissions'
});
RolePermission.belongsTo(Role, {
  foreignKey: 'role_id',
  as: 'role'
});

Permission.hasMany(RolePermission, {
  foreignKey: 'permission_id',
  as: 'rolePermissions'
});
RolePermission.belongsTo(Permission, {
  foreignKey: 'permission_id',
  as: 'permission'
});

// One-to-Many: Role -> UserRoleAssignment
Role.hasMany(UserRoleAssignment, {
  foreignKey: 'role_id',
  as: 'assignments'
});
UserRoleAssignment.belongsTo(Role, {
  foreignKey: 'role_id',
  as: 'role'
});

export {
  sequelize,
  Permission,
  Role,
  RolePermission,
  UserRoleAssignment,
  OutboxEvent
};
