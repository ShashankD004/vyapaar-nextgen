import { BadRequestError, ForbiddenError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Source-service HTTP adapter with chunked pagination.
 * Never accesses another microservice's database directly.
 */
const testSourceProviders = new Map();

export function registerTestSourceProvider(exportType, providerFn) {
  testSourceProviders.set(exportType, providerFn);
}

export function clearTestSourceProviders() {
  testSourceProviders.clear();
}

const SERVICE_ENDPOINT_MAP = {
  customers: { urlKey: 'customers', path: '/api/v1/customers' },
  products: { urlKey: 'products', path: '/api/v1/products' },
  invoices: { urlKey: 'invoices', path: '/api/v1/invoices' },
  payments: { urlKey: 'payments', path: '/api/v1/payments' },
  credit_notes: { urlKey: 'creditNotes', path: '/api/v1/credit-notes' },
  reconciliation: { urlKey: 'reconciliation', path: '/api/v1/reconciliation/sessions' },
  collections: { urlKey: 'collections', path: '/api/v1/collections/cases' },
  communications: { urlKey: 'communications', path: '/api/v1/communications/messages' },
  audit: { urlKey: 'audit', path: '/api/v1/audit/events' },
  analytics: { urlKey: 'intelligence', path: '/api/v1/intelligence/risk-assessments' }
};

export class SourceAdapterService {
  async fetchChunked({
    exportType,
    organizationId,
    authHeader,
    correlationId,
    filters = {},
    maxRows = config.limits.maxRows,
    onProgress
  }) {
    const testProvider = testSourceProviders.get(exportType);
    if (testProvider) {
      const allRows = await testProvider({ organizationId, filters });
      const capped = (allRows || []).slice(0, maxRows);
      if (onProgress) await onProgress(capped.length, capped.length);
      return capped;
    }

    const endpoint = SERVICE_ENDPOINT_MAP[exportType];
    if (!endpoint) {
      throw new BadRequestError(`Unsupported exportType: ${exportType}`);
    }

    const baseUrl = config.services[endpoint.urlKey];
    const collected = [];
    let page = 1;
    const limit = 100;

    while (collected.length < maxRows) {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit)
      });
      if (filters.status) qs.set('status', filters.status);
      if (filters.dateFrom) qs.set('dateFrom', filters.dateFrom);
      if (filters.dateTo) qs.set('dateTo', filters.dateTo);
      if (filters.q) qs.set('q', filters.q);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      let resp;
      try {
        resp = await fetch(`${baseUrl}${endpoint.path}?${qs.toString()}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(authHeader ? { Authorization: authHeader } : {}),
            'x-organization-id': organizationId,
            ...(correlationId ? { 'x-correlation-id': correlationId } : {})
          },
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeout);
      }

      if (resp.status === 401 || resp.status === 403) {
        throw new ForbiddenError(
          `Source service '${exportType}' denied authorization (HTTP ${resp.status})`
        );
      }
      if (!resp.ok) {
        throw new BadRequestError(
          `Source service '${exportType}' returned HTTP ${resp.status}`
        );
      }

      const json = await resp.json();
      const items = Array.isArray(json.data) ? json.data : json.data?.items || [];
      if (items.length === 0) break;

      for (const row of items) {
        if (collected.length >= maxRows) break;
        collected.push(this.#normalizeRow(exportType, row));
      }

      const totalPages = json.meta?.pagination?.totalPages || 1;
      if (onProgress) {
        await onProgress(collected.length, json.meta?.pagination?.total || collected.length);
      }
      if (page >= totalPages) break;
      page += 1;
    }

    return collected;
  }

  #normalizeRow(exportType, row) {
    if (exportType === 'customers') {
      return {
        ...row,
        name: row.customer_name || row.display_name || row.name || '',
        customer_name: row.customer_name || row.display_name || row.name || '',
        business_type: row.customer_type || row.business_type || 'individual',
        primary_email: row.email || row.primary_email || '',
        primary_phone: row.phone || row.primary_phone || '',
        created_at: row.created_at || row.createdAt || ''
      };
    }
    if (exportType === 'payments') {
      return {
        ...row,
        customer_name: row.customer_name || row.customer_name_snapshot || ''
      };
    }
    if (exportType === 'products') {
      return {
        ...row,
        category_name: row.category?.name || row.category_name || '',
        unit_code: row.unit?.code || row.unit_code || '',
        tax_code: row.taxCategory?.code || row.tax_code || ''
      };
    }
    return row;
  }
}

export const sourceAdapterService = new SourceAdapterService();
