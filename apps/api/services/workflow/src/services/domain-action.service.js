import { env } from '../config/env.js';

let customActionExecutor = null;

export function setDomainActionExecutorForTest(fn) {
  customActionExecutor = fn;
}

const ACTION_MAP = {
  'credit_notes.issue': (entityId) => ({
    url: `${env.creditNotesServiceUrl}/api/v1/credit-notes/${entityId}/issue`,
    method: 'POST'
  }),
  'invoices.issue': (entityId) => ({
    url: `${env.invoicesServiceUrl}/api/v1/invoices/${entityId}/issue`,
    method: 'POST'
  }),
  'payments.reverse': (entityId) => ({
    url: `${env.paymentsServiceUrl}/api/v1/payments/${entityId}/reverse`,
    method: 'POST'
  }),
  'collections.assign': (entityId) => ({
    url: `${env.collectionsServiceUrl}/api/v1/collections/cases/${entityId}/assign`,
    method: 'POST'
  }),
  'exports.run': (entityId) => ({
    url: `${env.exportsServiceUrl}/api/v1/exports`,
    method: 'POST',
    defaultBody: { sourceType: entityId }
  }),
  'reporting.run': (entityId) => ({
    url: `${env.reportingServiceUrl}/api/v1/reports/${entityId}/run`,
    method: 'POST'
  })
};

export async function executeDomainAction({
  actionTarget,
  organizationId,
  entityId,
  contextPayload = {},
  authHeader
}) {
  if (customActionExecutor) {
    return customActionExecutor({ actionTarget, organizationId, entityId, contextPayload, authHeader });
  }

  const builder = ACTION_MAP[actionTarget];
  if (!builder) {
    throw new Error(`Unsupported domain action target: ${actionTarget}`);
  }

  const spec = builder(entityId);
  const res = await fetch(spec.url, {
    method: spec.method,
    headers: {
      'Content-Type': 'application/json',
      ...(authHeader ? { Authorization: authHeader } : {}),
      'x-organization-id': organizationId
    },
    body: JSON.stringify(contextPayload.actionPayload || spec.defaultBody || {})
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Domain action ${actionTarget} failed with HTTP ${res.status}: ${errText}`);
  }

  return res.json().catch(() => ({ ok: true }));
}
