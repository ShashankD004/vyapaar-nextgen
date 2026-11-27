import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { requirePlatformPermission } from '../middleware/authorization.js';
import {
  getAdmins,
  postAdmin,
  getRoles,
  getPermissions,
  getOrganizations,
  postSuspendOrg,
  postReactivateOrg,
  getOrgHistory,
  getPlans,
  getFeatureFlags,
  postFeatureFlag,
  postEvaluateFlag,
  postRollbackFlag,
  getFlagHistory,
  getConfigurations,
  patchConfiguration,
  getConfigHistory,
  getOperationsServices,
  getSupportCases,
  postSupportCase,
  postSupportAssign,
  postSupportNote,
  postSupportEscalate,
  postSupportResolve,
  getBreakGlassRequests,
  postBreakGlassRequest,
  postApproveBreakGlass,
  postVerifyBreakGlass,
  postRevokeBreakGlass,
  getSecurityIncidents,
  postSecurityIncident,
  patchSecurityIncident,
  getAnalyticsOverview
} from '../controllers/platform-admin.controller.js';

const router = Router();
router.use(authenticate);

// Platform Admin RBAC & Profiles
router.get('/admins', requirePlatformPermission('platform.admins.manage'), getAdmins);
router.post('/admins', requirePlatformPermission('platform.admins.manage'), postAdmin);
router.get('/roles', requirePlatformPermission('platform.operations.read'), getRoles);
router.get('/permissions', requirePlatformPermission('platform.operations.read'), getPermissions);

// Organization Lifecycle
router.get('/organizations', requirePlatformPermission('platform.organizations.read'), getOrganizations);
router.post('/organizations/:id/suspend', requirePlatformPermission('platform.organizations.suspend'), postSuspendOrg);
router.post('/organizations/:id/reactivate', requirePlatformPermission('platform.organizations.reactivate'), postReactivateOrg);
router.get('/organizations/:id/history', requirePlatformPermission('platform.organizations.read'), getOrgHistory);

// Subscriptions Admin Boundary
router.get('/plans', requirePlatformPermission('platform.subscriptions.read'), getPlans);

// Feature Flags
router.get('/feature-flags', requirePlatformPermission('platform.features.read'), getFeatureFlags);
router.post('/feature-flags', requirePlatformPermission('platform.features.manage'), postFeatureFlag);
router.get('/feature-flags/:id/evaluate', requirePlatformPermission('platform.features.read'), postEvaluateFlag);
router.post('/feature-flags/:id/rollback', requirePlatformPermission('platform.features.manage'), postRollbackFlag);
router.get('/feature-flags/:id/history', requirePlatformPermission('platform.features.read'), getFlagHistory);

// Configuration
router.get('/configuration', requirePlatformPermission('platform.configuration.read'), getConfigurations);
router.patch('/configuration/:key', requirePlatformPermission('platform.configuration.manage'), patchConfiguration);
router.get('/configuration/:key/history', requirePlatformPermission('platform.configuration.read'), getConfigHistory);

// Operations & Analytics
router.get('/operations/services', requirePlatformPermission('platform.operations.read'), getOperationsServices);
router.get('/analytics/overview', requirePlatformPermission('platform.operations.read'), getAnalyticsOverview);

// Support Cases
router.get('/support-cases', requirePlatformPermission('platform.support.create'), getSupportCases);
router.post('/support-cases', requirePlatformPermission('platform.support.create'), postSupportCase);
router.post('/support-cases/:id/assign', requirePlatformPermission('platform.support.manage'), postSupportAssign);
router.post('/support-cases/:id/notes', requirePlatformPermission('platform.support.create'), postSupportNote);
router.post('/support-cases/:id/escalate', requirePlatformPermission('platform.support.manage'), postSupportEscalate);
router.post('/support-cases/:id/resolve', requirePlatformPermission('platform.support.manage'), postSupportResolve);

// Break-Glass Dual Control
router.get('/break-glass/requests', requirePlatformPermission('platform.break_glass.request'), getBreakGlassRequests);
router.post('/break-glass/requests', requirePlatformPermission('platform.break_glass.request'), postBreakGlassRequest);
router.post('/break-glass/requests/:id/approve', requirePlatformPermission('platform.break_glass.approve'), postApproveBreakGlass);
router.post('/break-glass/requests/:id/verify', requirePlatformPermission('platform.break_glass.request'), postVerifyBreakGlass);
router.post('/break-glass/requests/:id/revoke', requirePlatformPermission('platform.break_glass.approve'), postRevokeBreakGlass);

// Security Incidents
router.get('/security/incidents', requirePlatformPermission('platform.security.read'), getSecurityIncidents);
router.post('/security/incidents', requirePlatformPermission('platform.security.manage'), postSecurityIncident);
router.patch('/security/incidents/:id', requirePlatformPermission('platform.security.manage'), patchSecurityIncident);

export default router;
