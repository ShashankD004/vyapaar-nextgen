import { Organization } from './Organization.js';
import { OrganizationMember } from './OrganizationMember.js';
import { OrganizationInvitation } from './OrganizationInvitation.js';
import { OrganizationSettings } from './OrganizationSettings.js';
import { OutboxEvent } from './OutboxEvent.js';

// Define associations
Organization.hasMany(OrganizationMember, {
  foreignKey: 'organization_id',
  as: 'members'
});
OrganizationMember.belongsTo(Organization, {
  foreignKey: 'organization_id',
  as: 'organization'
});

Organization.hasOne(OrganizationSettings, {
  foreignKey: 'organization_id',
  as: 'settings'
});
OrganizationSettings.belongsTo(Organization, {
  foreignKey: 'organization_id',
  as: 'organization'
});

Organization.hasMany(OrganizationInvitation, {
  foreignKey: 'organization_id',
  as: 'invitations'
});
OrganizationInvitation.belongsTo(Organization, {
  foreignKey: 'organization_id',
  as: 'organization'
});

export {
  Organization,
  OrganizationMember,
  OrganizationInvitation,
  OrganizationSettings,
  OutboxEvent
};

