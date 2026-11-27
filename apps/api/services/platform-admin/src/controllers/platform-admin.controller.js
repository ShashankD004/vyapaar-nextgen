import { AppError } from '@vyapaar/shared';
import {
  PlatformAdminProfile,
  OrganizationAdminAction,
  PlatformFeatureFlag,
  PlatformFeatureFlagVersion,
  PlatformConfiguration,
  PlatformConfigurationVersion,
  PlatformSupportCase,
  PlatformSupportNote,
  PlatformBreakGlassRequest,
  PlatformSecurityIncident
} from '../models/index.js';
import { PLATFORM_PERMISSIONS, PLATFORM_ROLE_PERMISSIONS } from '../constants/platform-rbac.js';
import {
  listOrganizations,
  suspendOrganization,
  reactivateOrganization,
  listSubscriptionPlans,
  createOrUpdateFeatureFlag,
  rollbackFeatureFlag,
  evaluateFeatureFlagDeterministic,
  sanitizeConfigurationRecord,
  upsertConfiguration,
  createBreakGlassRequest,
  approveBreakGlassRequest,
  validateActiveBreakGlass,
  checkPlatformServicesHealth,
  createSupportCase
} from '../services/platform-admin.service.js';
import { ok } from '../utils/response.js';

export async function getAdmins(_req, res, next) {
  try {
    const admins = await PlatformAdminProfile.findAll({ order: [['createdAt', 'DESC']] });
    return ok(res, admins);
  } catch (err) { return next(err); }
}

export async function postAdmin(req, res, next) {
  try {
    const admin = await PlatformAdminProfile.create({ ...req.body, createdBy: req.user.id });
    return ok(res, admin, 201);
  } catch (err) { return next(err); }
}

export async function getRoles(_req, res) {
  return ok(res, PLATFORM_ROLE_PERMISSIONS);
}

export async function getPermissions(_req, res) {
  return ok(res, PLATFORM_PERMISSIONS);
}

export async function getOrganizations(req, res, next) {
  try {
    const orgs = await listOrganizations(req.authHeader, req.query.q || '');
    return ok(res, orgs);
  } catch (err) { return next(err); }
}

export async function postSuspendOrg(req, res, next) {
  try {
    const action = await suspendOrganization({
      organizationId: req.params.id,
      reason: req.body?.reason,
      actorAdminId: req.user.id,
      authHeader: req.authHeader
    });
    return ok(res, action);
  } catch (err) { return next(err); }
}

export async function postReactivateOrg(req, res, next) {
  try {
    const action = await reactivateOrganization({
      organizationId: req.params.id,
      reason: req.body?.reason,
      actorAdminId: req.user.id,
      authHeader: req.authHeader
    });
    return ok(res, action);
  } catch (err) { return next(err); }
}

export async function getOrgHistory(req, res, next) {
  try {
    const rows = await OrganizationAdminAction.findAll({
      where: { organizationId: req.params.id },
      order: [['createdAt', 'DESC']]
    });
    return ok(res, rows);
  } catch (err) { return next(err); }
}

export async function getPlans(req, res, next) {
  try {
    const plans = await listSubscriptionPlans(req.authHeader);
    return ok(res, plans);
  } catch (err) { return next(err); }
}

export async function getFeatureFlags(_req, res, next) {
  try {
    const flags = await PlatformFeatureFlag.findAll({ order: [['flagKey', 'ASC']] });
    return ok(res, flags);
  } catch (err) { return next(err); }
}

export async function postFeatureFlag(req, res, next) {
  try {
    const flag = await createOrUpdateFeatureFlag(req.body, req.user.id);
    return ok(res, flag, 201);
  } catch (err) { return next(err); }
}

export async function postEvaluateFlag(req, res, next) {
  try {
    const flag = await PlatformFeatureFlag.findByPk(req.params.id);
    if (!flag) throw new AppError('Feature flag not found', 404, 'FLAG_NOT_FOUND');
    const active = evaluateFeatureFlagDeterministic(flag, {
      organizationId: req.query.organizationId || 'default',
      environment: req.query.environment || 'production'
    });
    return ok(res, { flagKey: flag.flagKey, enabled: active });
  } catch (err) { return next(err); }
}

export async function postRollbackFlag(req, res, next) {
  try {
    const flag = await rollbackFeatureFlag(req.params.id, Number(req.body.version), req.user.id);
    return ok(res, flag);
  } catch (err) { return next(err); }
}

export async function getFlagHistory(req, res, next) {
  try {
    const versions = await PlatformFeatureFlagVersion.findAll({
      where: { flagId: req.params.id },
      order: [['version', 'DESC']]
    });
    return ok(res, versions);
  } catch (err) { return next(err); }
}

export async function getConfigurations(_req, res, next) {
  try {
    const rows = await PlatformConfiguration.findAll({ order: [['configKey', 'ASC']] });
    return ok(res, rows.map(sanitizeConfigurationRecord));
  } catch (err) { return next(err); }
}

export async function patchConfiguration(req, res, next) {
  try {
    const cfg = await upsertConfiguration(req.params.key, req.body, req.user.id);
    return ok(res, cfg);
  } catch (err) { return next(err); }
}

export async function getConfigHistory(req, res, next) {
  try {
    const cfg = await PlatformConfiguration.findOne({ where: { configKey: req.params.key } });
    if (!cfg) throw new AppError('Configuration not found', 404, 'CONFIG_NOT_FOUND');
    const history = await PlatformConfigurationVersion.findAll({
      where: { configurationId: cfg.id },
      order: [['version', 'DESC']]
    });
    return ok(res, history);
  } catch (err) { return next(err); }
}

export async function getOperationsServices(_req, res, next) {
  try {
    const services = await checkPlatformServicesHealth();
    return ok(res, services);
  } catch (err) { return next(err); }
}

export async function getSupportCases(_req, res, next) {
  try {
    const cases = await PlatformSupportCase.findAll({
      include: [{ model: PlatformSupportNote, as: 'notes' }],
      order: [['createdAt', 'DESC']]
    });
    return ok(res, cases);
  } catch (err) { return next(err); }
}

export async function postSupportCase(req, res, next) {
  try {
    const c = await createSupportCase(req.body, req.user.id);
    return ok(res, c, 201);
  } catch (err) { return next(err); }
}

export async function postSupportAssign(req, res, next) {
  try {
    const c = await PlatformSupportCase.findByPk(req.params.id);
    if (!c) throw new AppError('Support case not found', 404, 'CASE_NOT_FOUND');
    await c.update({ assignedAdminId: req.body.assignedAdminId, status: 'ASSIGNED' });
    return ok(res, c);
  } catch (err) { return next(err); }
}

export async function postSupportNote(req, res, next) {
  try {
    const note = await PlatformSupportNote.create({
      caseId: req.params.id,
      authorAdminId: req.user.id,
      note: req.body.note
    });
    return ok(res, note, 201);
  } catch (err) { return next(err); }
}

export async function postSupportEscalate(req, res, next) {
  try {
    const c = await PlatformSupportCase.findByPk(req.params.id);
    if (!c) throw new AppError('Support case not found', 404, 'CASE_NOT_FOUND');
    await c.update({ status: 'ESCALATED', escalatedAt: new Date() });
    return ok(res, c);
  } catch (err) { return next(err); }
}

export async function postSupportResolve(req, res, next) {
  try {
    const c = await PlatformSupportCase.findByPk(req.params.id);
    if (!c) throw new AppError('Support case not found', 404, 'CASE_NOT_FOUND');
    await c.update({ status: 'RESOLVED', resolvedAt: new Date() });
    return ok(res, c);
  } catch (err) { return next(err); }
}

export async function getBreakGlassRequests(_req, res, next) {
  try {
    const rows = await PlatformBreakGlassRequest.findAll({ order: [['createdAt', 'DESC']] });
    return ok(res, rows);
  } catch (err) { return next(err); }
}

export async function postBreakGlassRequest(req, res, next) {
  try {
    const r = await createBreakGlassRequest({
      targetOrganizationId: req.body.targetOrganizationId,
      requestedByAdminId: req.user.id,
      reason: req.body.reason,
      scope: req.body.scope,
      expiresInMinutes: req.body.expiresInMinutes || 60
    });
    return ok(res, r, 201);
  } catch (err) { return next(err); }
}

export async function postApproveBreakGlass(req, res, next) {
  try {
    const r = await approveBreakGlassRequest(req.params.id, req.user.id);
    return ok(res, r);
  } catch (err) { return next(err); }
}

export async function postVerifyBreakGlass(req, res, next) {
  try {
    const r = await validateActiveBreakGlass(req.params.id, req.body?.scope);
    return ok(res, r);
  } catch (err) { return next(err); }
}

export async function postRevokeBreakGlass(req, res, next) {
  try {
    const r = await PlatformBreakGlassRequest.findByPk(req.params.id);
    if (!r) throw new AppError('Break-glass request not found', 404, 'REQUEST_NOT_FOUND');
    await r.update({ status: 'REVOKED', revokedByAdminId: req.user.id, revokedAt: new Date() });
    return ok(res, r);
  } catch (err) { return next(err); }
}

export async function getSecurityIncidents(_req, res, next) {
  try {
    const rows = await PlatformSecurityIncident.findAll({ order: [['createdAt', 'DESC']] });
    return ok(res, rows);
  } catch (err) { return next(err); }
}

export async function postSecurityIncident(req, res, next) {
  try {
    const inc = await PlatformSecurityIncident.create({ ...req.body, createdByAdminId: req.user.id });
    return ok(res, inc, 201);
  } catch (err) { return next(err); }
}

export async function patchSecurityIncident(req, res, next) {
  try {
    const inc = await PlatformSecurityIncident.findByPk(req.params.id);
    if (!inc) throw new AppError('Security incident not found', 404, 'INCIDENT_NOT_FOUND');
    await inc.update(req.body);
    return ok(res, inc);
  } catch (err) { return next(err); }
}

export async function getAnalyticsOverview(_req, res, next) {
  try {
    const [admins, flags, cases, incidents] = await Promise.all([
      PlatformAdminProfile.count(),
      PlatformFeatureFlag.count(),
      PlatformSupportCase.count(),
      PlatformSecurityIncident.count()
    ]);
    return ok(res, {
      platformAdminsCount: admins,
      featureFlagsCount: flags,
      supportCasesCount: cases,
      securityIncidentsCount: incidents,
      generatedAt: new Date().toISOString()
    });
  } catch (err) { return next(err); }
}
