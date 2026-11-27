export const platformAdminOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Platform Admin Service',
    version: '0.1.0',
    description: 'Platform-level SaaS governance, organization suspension, feature flags, config versioning, support cases, break-glass approvals, and security monitoring.'
  },
  paths: {
    '/api/v1/platform-admin/organizations': { get: { summary: 'List organizations via Organizations Service' } },
    '/api/v1/platform-admin/feature-flags': { get: { summary: 'List feature flags' }, post: { summary: 'Create or version feature flag' } },
    '/api/v1/platform-admin/operations/services': { get: { summary: 'Check live platform service health' } },
    '/api/v1/platform-admin/break-glass/requests': { post: { summary: 'Request dual-control break-glass access' } }
  }
};
