import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';

export class UpstreamClientService {
  constructor() {
    this._mockInvoices = new Map();
    this._mockCustomers = new Map();
    this._mockPaymentHistories = new Map();
  }

  setMockInvoice(invoiceId, invoiceData) {
    this._mockInvoices.set(invoiceId, invoiceData);
  }

  setMockCustomer(customerId, customerData) {
    this._mockCustomers.set(customerId, customerData);
  }

  setMockPaymentHistory(invoiceId, historyData) {
    this._mockPaymentHistories.set(invoiceId, historyData);
  }

  clearMocks() {
    this._mockInvoices.clear();
    this._mockCustomers.clear();
    this._mockPaymentHistories.clear();
  }

  async getInvoice(invoiceId, organizationId, token = null) {
    if (this._mockInvoices.has(invoiceId)) {
      const inv = this._mockInvoices.get(invoiceId);
      if (inv.organization_id && inv.organization_id !== organizationId) {
        const err = new Error('Cross-tenant invoice reference is not allowed');
        err.statusCode = 404;
        throw err;
      }
      return inv;
    }

    try {
      const res = await fetch(`${config.services.invoices}/api/v1/invoices/${invoiceId}`, {
        method: 'GET',
        headers: {
          Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
          'X-Organization-Id': organizationId,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err = new Error(body.message || body.error?.message || `Invoice Service returned ${res.status}`);
        err.statusCode = res.status;
        throw err;
      }

      const body = await res.json();
      return body.data?.invoice || body.data || body;
    } catch (err) {
      if (err.statusCode) throw err;
      logger.error('Error fetching invoice from Invoices Service:', err);
      return null;
    }
  }

  async listInvoices(organizationId, filters = {}, token = null) {
    if (this._mockInvoices.size > 0) {
      let invoices = Array.from(this._mockInvoices.values()).filter(
        (inv) => inv.organization_id === organizationId
      );
      if (filters.customerId) {
        invoices = invoices.filter((inv) => inv.customer_id === filters.customerId);
      }
      if (filters.status) {
        invoices = invoices.filter((inv) => inv.status === filters.status);
      }
      return invoices;
    }

    try {
      const allInvoices = [];
      let page = 1;
      let totalPages = 1;

      do {
        const url = new URL(`${config.services.invoices}/api/v1/invoices`);
        if (filters.customerId) url.searchParams.set('customerId', filters.customerId);
        if (filters.status) url.searchParams.set('status', filters.status);
        url.searchParams.set('page', String(page));
        url.searchParams.set('limit', '100');

        const res = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
            'X-Organization-Id': organizationId,
            'Content-Type': 'application/json'
          }
        });

        if (!res.ok) {
          return allInvoices;
        }

        const body = await res.json();
        const rows = body.data?.invoices || body.data || [];
        allInvoices.push(...rows);
        totalPages = Number(body.meta?.totalPages || body.pagination?.totalPages || 1);
        page += 1;
      } while (page <= totalPages);

      return allInvoices;
    } catch (err) {
      logger.error('Error listing invoices from Invoices Service:', err);
      return [];
    }
  }

  async getCustomer(customerId, organizationId, token = null) {
    if (this._mockCustomers.has(customerId)) {
      const c = this._mockCustomers.get(customerId);
      if (c.organization_id && c.organization_id !== organizationId) {
        const err = new Error('Cross-tenant customer reference is not allowed');
        err.statusCode = 404;
        throw err;
      }
      return c;
    }

    try {
      const res = await fetch(`${config.services.customers}/api/v1/customers/${customerId}`, {
        method: 'GET',
        headers: {
          Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
          'X-Organization-Id': organizationId,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err = new Error(body.message || body.error?.message || `Customer Service returned ${res.status}`);
        err.statusCode = res.status;
        throw err;
      }

      const body = await res.json();
      return body.data?.customer || body.data || body;
    } catch (err) {
      if (err.statusCode) throw err;
      logger.error('Error fetching customer from Customers Service:', err);
      return null;
    }
  }

  async getInvoicePaymentHistory(invoiceId, organizationId, token = null) {
    if (this._mockPaymentHistories.has(invoiceId)) {
      return this._mockPaymentHistories.get(invoiceId);
    }

    try {
      const res = await fetch(`${config.services.payments}/api/v1/payments/invoices/${invoiceId}`, {
        method: 'GET',
        headers: {
          Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
          'X-Organization-Id': organizationId,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        return { allocations: [], totalAllocated: '0.00' };
      }

      const body = await res.json();
      return body.data || { allocations: [], totalAllocated: '0.00' };
    } catch (err) {
      logger.error('Error fetching payment history from Payments Service:', err);
      return { allocations: [], totalAllocated: '0.00' };
    }
  }
}

export const upstreamClient = new UpstreamClientService();
