import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';

export class UpstreamClientService {
  constructor() {
    this.mockRegistry = new Map();
  }

  setMockResponse(key, data) {
    this.mockRegistry.set(key, data);
  }

  clearMocks() {
    this.mockRegistry.clear();
  }

  async getCustomer(customerId, organizationId, token) {
    const mockKey = `customer:${organizationId}:${customerId}`;
    if (this.mockRegistry.has(mockKey)) {
      return this.mockRegistry.get(mockKey);
    }

    try {
      const url = `${config.services.customers}/api/v1/customers/${customerId}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Organization-Id': organizationId
        }
      });
      if (!res.ok) return null;
      const body = await res.json();
      return body.data || null;
    } catch (err) {
      logger.warn(`[UpstreamClient] Failed to fetch customer ${customerId}:`, err.message);
      return null;
    }
  }

  async getInvoice(invoiceId, organizationId, token) {
    const mockKey = `invoice:${organizationId}:${invoiceId}`;
    if (this.mockRegistry.has(mockKey)) {
      return this.mockRegistry.get(mockKey);
    }

    try {
      const url = `${config.services.invoices}/api/v1/invoices/${invoiceId}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Organization-Id': organizationId
        }
      });
      if (!res.ok) return null;
      const body = await res.json();
      return body.data || null;
    } catch (err) {
      logger.warn(`[UpstreamClient] Failed to fetch invoice ${invoiceId}:`, err.message);
      return null;
    }
  }

  async getPayment(paymentId, organizationId, token) {
    const mockKey = `payment:${organizationId}:${paymentId}`;
    if (this.mockRegistry.has(mockKey)) {
      return this.mockRegistry.get(mockKey);
    }

    try {
      const url = `${config.services.payments}/api/v1/payments/${paymentId}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Organization-Id': organizationId
        }
      });
      if (!res.ok) return null;
      const body = await res.json();
      return body.data || null;
    } catch (err) {
      logger.warn(`[UpstreamClient] Failed to fetch payment ${paymentId}:`, err.message);
      return null;
    }
  }
}

export const upstreamClient = new UpstreamClientService();
