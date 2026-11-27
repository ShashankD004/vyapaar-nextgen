export const subscriptionsOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Subscriptions Service',
    version: '0.1.0',
    description: 'SaaS plan catalogue, subscription lifecycle, exact BigInt billing, entitlements, and usage enforcement.'
  },
  paths: {
    '/api/v1/subscriptions/plans': { get: { summary: 'List public subscription plans' } },
    '/api/v1/subscriptions/current': { get: { summary: 'Get active organization subscription' } },
    '/api/v1/subscriptions': { post: { summary: 'Create trial or pending-activation subscription' } },
    '/api/v1/subscriptions/entitlements': { get: { summary: 'List organization feature entitlements' } },
    '/api/v1/subscriptions/usage/{featureCode}': { get: { summary: 'Check feature entitlement and usage limit' } }
  }
};
