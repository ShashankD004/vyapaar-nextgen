import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';

export class UpstreamClientService {
  constructor() {
    this._mockCustomers = new Map();
    this._mockInvoices = new Map();
  }

  setMockCustomer(customerId, customerData) {
    this._mockCustomers.set(customerId, customerData);
  }

  setMockInvoice(invoiceId, invoiceData) {
    this._mockInvoices.set(invoiceId, invoiceData);
  }

  clearMocks() {
    this._mockCustomers.clear();
    this._mockInvoices.clear();
  }

  async getCustomer(customerId, organizationId, token) {
    if (this._mockCustomers.has(customerId)) {
      const mock = this._mockCustomers.get(customerId);
      if (mock.organization_id && mock.organization_id !== organizationId) {
        const error = new Error('Customer belongs to a different organization');
        error.statusCode = 400;
        throw error;
      }
      return mock;
    }

    try {
      const res = await fetch(`${config.customers.url}/api/v1/customers/${customerId}`, {
        method: 'GET',
        headers: {
          Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
          'X-Organization-Id': organizationId,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err = new Error(body.message || body.error?.message || `Customers service returned ${res.status}`);
        err.statusCode = res.status;
        throw err;
      }

      const body = await res.json();
      const customer = body.data || body;

      if (customer.organization_id && customer.organization_id !== organizationId) {
        const err = new Error('Cross-tenant customer reference is not allowed');
        err.statusCode = 400;
        throw err;
      }

      return customer;
    } catch (err) {
      if (err.statusCode) throw err;
      logger.error('Error fetching customer from Customers Service:', err);
      const serviceErr = new Error('Customers Service is currently unavailable');
      serviceErr.statusCode = 503;
      throw serviceErr;
    }
  }

  async getInvoice(invoiceId, organizationId, token) {
    if (this._mockInvoices.has(invoiceId)) {
      const mock = this._mockInvoices.get(invoiceId);
      if (mock.organization_id && mock.organization_id !== organizationId) {
        const error = new Error('Invoice belongs to a different organization');
        error.statusCode = 400;
        throw error;
      }
      return mock;
    }

    try {
      const res = await fetch(`${config.invoices.url}/api/v1/invoices/${invoiceId}`, {
        method: 'GET',
        headers: {
          Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
          'X-Organization-Id': organizationId,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err = new Error(body.message || body.error?.message || `Invoices service returned ${res.status}`);
        err.statusCode = res.status;
        throw err;
      }

      const body = await res.json();
      const invoice = body.data || body;

      if (invoice.organization_id && invoice.organization_id !== organizationId) {
        const err = new Error('Cross-tenant invoice reference is not allowed');
        err.statusCode = 400;
        throw err;
      }

      return invoice;
    } catch (err) {
      if (err.statusCode) throw err;
      logger.error('Error fetching invoice from Invoices Service:', err);
      const serviceErr = new Error('Invoices Service is currently unavailable');
      serviceErr.statusCode = 503;
      throw serviceErr;
    }
  }
}

export const upstreamClientService = new UpstreamClientService();
