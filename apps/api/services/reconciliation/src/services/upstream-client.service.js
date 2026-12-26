import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';

export class UpstreamClientService {
  constructor() {
    this._mockPayments = new Map();
    this._mockCustomers = new Map();
  }

  setMockPayment(paymentId, paymentData) {
    this._mockPayments.set(paymentId, paymentData);
  }

  setMockCustomer(customerId, customerData) {
    this._mockCustomers.set(customerId, customerData);
  }

  clearMocks() {
    this._mockPayments.clear();
    this._mockCustomers.clear();
  }

  async listPayments(organizationId, filters = {}, token = null) {
    if (this._mockPayments.size > 0) {
      let payments = Array.from(this._mockPayments.values()).filter(
        (p) => p.organization_id === organizationId
      );

      if (filters.currency) {
        payments = payments.filter((p) => p.currency === filters.currency);
      }
      if (filters.status) {
        payments = payments.filter((p) => p.status === filters.status);
      }
      return payments;
    }

    try {
      const allPayments = [];
      let page = 1;
      let totalPages = 1;

      do {
        const url = new URL(`${config.payments.url}/api/v1/payments`);
        if (filters.currency) url.searchParams.set('currency', filters.currency);
        if (filters.dateFrom) url.searchParams.set('dateFrom', filters.dateFrom);
        if (filters.dateTo) url.searchParams.set('dateTo', filters.dateTo);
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
          const body = await res.json().catch(() => ({}));
          const err = new Error(body.message || body.error?.message || `Payments service returned ${res.status}`);
          err.statusCode = res.status;
          throw err;
        }

        const body = await res.json();
        const rows = body.data?.payments || body.data || [];
        allPayments.push(...rows);
        totalPages = Number(body.meta?.totalPages || 1);
        page += 1;
      } while (page <= totalPages);

      return allPayments;
    } catch (err) {
      if (err.statusCode) throw err;
      logger.error('Error fetching payments from Payments Service:', err);
      // Return empty array on connection error in dev rather than crashing
      return [];
    }
  }

  async getPayment(paymentId, organizationId, token = null) {
    if (this._mockPayments.has(paymentId)) {
      const p = this._mockPayments.get(paymentId);
      if (p.organization_id && p.organization_id !== organizationId) {
        const err = new Error('Cross-tenant payment reference is not allowed');
        err.statusCode = 404;
        throw err;
      }
      return p;
    }

    try {
      const res = await fetch(`${config.payments.url}/api/v1/payments/${paymentId}`, {
        method: 'GET',
        headers: {
          Authorization: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : '',
          'X-Organization-Id': organizationId,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err = new Error(body.message || body.error?.message || `Payments service returned ${res.status}`);
        err.statusCode = res.status;
        throw err;
      }

      const body = await res.json();
      const payment = body.data?.payment || body.data || body;

      if (payment.organization_id && payment.organization_id !== organizationId) {
        const err = new Error('Cross-tenant payment reference is not allowed');
        err.statusCode = 404;
        throw err;
      }

      return payment;
    } catch (err) {
      if (err.statusCode) throw err;
      logger.error('Error fetching payment from Payments Service:', err);
      const serviceErr = new Error('Payments Service is currently unavailable');
      serviceErr.statusCode = 503;
      throw serviceErr;
    }
  }
}

export const upstreamClientService = new UpstreamClientService();
