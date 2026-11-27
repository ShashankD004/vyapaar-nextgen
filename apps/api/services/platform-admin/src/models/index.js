import { sequelize } from '../config/database.js';
import { PlatformAdminProfile } from './PlatformAdminProfile.js';
import { OrganizationAdminAction } from './OrganizationAdminAction.js';
import { PlatformFeatureFlag } from './PlatformFeatureFlag.js';
import { PlatformFeatureFlagVersion } from './PlatformFeatureFlagVersion.js';
import { PlatformConfiguration } from './PlatformConfiguration.js';
import { PlatformConfigurationVersion } from './PlatformConfigurationVersion.js';
import { PlatformSupportCase } from './PlatformSupportCase.js';
import { PlatformSupportNote } from './PlatformSupportNote.js';
import { PlatformBreakGlassRequest } from './PlatformBreakGlassRequest.js';
import { PlatformSecurityIncident } from './PlatformSecurityIncident.js';
import { OutboxEvent, ProcessedEvent } from './Events.js';

PlatformFeatureFlag.hasMany(PlatformFeatureFlagVersion, { foreignKey: 'flagId', as: 'versions' });
PlatformConfiguration.hasMany(PlatformConfigurationVersion, { foreignKey: 'configurationId', as: 'versions' });
PlatformSupportCase.hasMany(PlatformSupportNote, { foreignKey: 'caseId', as: 'notes' });

export {
  sequelize,
  PlatformAdminProfile,
  OrganizationAdminAction,
  PlatformFeatureFlag,
  PlatformFeatureFlagVersion,
  PlatformConfiguration,
  PlatformConfigurationVersion,
  PlatformSupportCase,
  PlatformSupportNote,
  PlatformBreakGlassRequest,
  PlatformSecurityIncident,
  OutboxEvent,
  ProcessedEvent
};
