import { NotFoundError, BadRequestError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Authorized client for fetching authoritative invoice snapshots from Invoices Service (Port 4006).
 * Never queries the Invoices database directly.
 */
const testInvoiceRegistry = new Map();

export function registerTestInvoice(invoice) {
  testInvoiceRegistry.set(`${invoice.organization_id}:${invoice.id}`, invoice);
}

export function clearTestInvoices() {
  testInvoiceRegistry.clear();
}

export class InvoiceClientService {
  async fetchInvoiceById(organizationId, invoiceId, { authHeader, correlationId } = {}) {
    const mock = testInvoiceRegistry.get(`${organizationId}:${invoiceId}`);
    if (mock) {
      return mock;
    }

    if (config.isTest && testInvoiceRegistry.size > 0) {
      // In isolated test mode with registered invoices, any unknown org/invoice is not found
      throw new NotFoundError('Source invoice not found in this organization');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const resp = await fetch(`${config.invoices.url}/api/v1/invoices/${invoiceId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
          'x-organization-id': organizationId,
          ...(correlationId ? { 'x-correlation-id': correlationId } : {})
        },
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (resp.status === 404) {
        throw new NotFoundError('Source invoice not found in this organization');
      }
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new BadRequestError(
          body?.error?.message || `Unable to retrieve source invoice (HTTP ${resp.status})`
        );
      }

      const json = await resp.json();
      return json?.data;
    } catch (err) {
      clearTimeout(timeout);
      if (err instanceof NotFoundError || err instanceof BadRequestError) {
        throw err;
      }
      throw new BadRequestError(`Invoices Service unavailable: ${err.message}`);
    }
  }
}

export const invoiceClient = new InvoiceClientService();
