import { config } from '../config/env.js';

const testSourceData = new Map();

export function registerTestSourceData(serviceKey, organizationId, records) {
  testSourceData.set(`${serviceKey}:${organizationId}`, records);
}

export function clearTestSourceData() {
  testSourceData.clear();
}

const SERVICE_PATHS = {
  invoices: { urlKey: 'invoices', path: '/api/v1/invoices' },
  payments: { urlKey: 'payments', path: '/api/v1/payments' },
  'credit-notes': { urlKey: 'creditNotes', path: '/api/v1/credit-notes' },
  collections: { urlKey: 'collections', path: '/api/v1/collections/cases' },
  reconciliation: { urlKey: 'reconciliation', path: '/api/v1/reconciliation/sessions' },
  customers: { urlKey: 'customers', path: '/api/v1/customers' },
  products: { urlKey: 'products', path: '/api/v1/products' },
  intelligence: { urlKey: 'intelligence', path: '/api/v1/intelligence/risk-assessments' },
  audit: { urlKey: 'audit', path: '/api/v1/audit/events' },
  workflow: { urlKey: 'workflow', path: '/api/v1/workflows/instances' }
};

export class SourceAdapterService {
  async fetchRecords(serviceKey, organizationId, { authHeader, correlationId, filters = {} } = {}) {
    const key = `${serviceKey}:${organizationId}`;
    if (testSourceData.has(key)) {
      return testSourceData.get(key) || [];
    }
    if (config.isTest && testSourceData.size > 0) {
      return [];
    }

    const mapping = SERVICE_PATHS[serviceKey];
    if (!mapping) return [];
    const baseUrl = config.services[mapping.urlKey];
    const qs = new URLSearchParams({ page: '1', limit: '100' });
    if (filters.dateFrom) qs.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) qs.set('dateTo', filters.dateTo);
    if (filters.status) qs.set('status', filters.status);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(`${baseUrl}${mapping.path}?${qs.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
          'x-organization-id': organizationId,
          ...(correlationId ? { 'x-correlation-id': correlationId } : {})
        },
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (!resp.ok) return [];
      const json = await resp.json();
      return Array.isArray(json.data) ? json.data : json.data?.items || [];
    } catch (_err) {
      return [];
    }
  }
}

export const sourceAdapter = new SourceAdapterService();
