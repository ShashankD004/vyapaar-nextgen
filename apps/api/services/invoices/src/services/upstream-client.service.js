import { BadRequestError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Authorized synchronous HTTP integration client for fetching verified Customers & Products data.
 */
export class UpstreamClientService {
  async fetchCustomerSnapshot(customerId, { authorization, organizationId, correlationId, fallbackSnapshot }) {
    if (authorization && config.customers?.url) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const resp = await fetch(`${config.customers.url}/api/v1/customers/${customerId}`, {
          method: 'GET',
          headers: {
            Authorization: authorization,
            'x-organization-id': organizationId,
            ...(correlationId ? { 'x-correlation-id': correlationId } : {})
          },
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (resp.ok) {
          const json = await resp.json();
          const c = json?.data;
          if (c) {
            const billingAddress =
              Array.isArray(c.addresses) && c.addresses.length > 0
                ? c.addresses.find((a) => a.address_type === 'billing' && a.is_default) ||
                  c.addresses.find((a) => a.address_type === 'billing') ||
                  c.addresses[0]
                : null;
            return {
              id: c.id,
              customer_code: c.customer_code || null,
              customer_name: c.customer_name || c.display_name,
              gstin: c.gstin || null,
              pan: c.pan || null,
              email: c.email || null,
              phone: c.phone || null,
              currency: c.currency || 'INR',
              payment_terms_days: c.payment_terms_days ?? 30,
              billing_address: billingAddress
            };
          }
        } else if (resp.status === 404 || resp.status === 400) {
          throw new BadRequestError(`Customer '${customerId}' not found in this organization`);
        }
      } catch (err) {
        if (err instanceof BadRequestError) throw err;
        // Network error when standalone services are offline: fall through to explicit fallback if supplied
      }
    }

    if (fallbackSnapshot && fallbackSnapshot.customer_name) {
      return {
        id: customerId,
        customer_code: fallbackSnapshot.customer_code || null,
        customer_name: fallbackSnapshot.customer_name,
        gstin: fallbackSnapshot.gstin || null,
        pan: fallbackSnapshot.pan || null,
        email: fallbackSnapshot.email || null,
        phone: fallbackSnapshot.phone || null,
        currency: fallbackSnapshot.currency || 'INR',
        payment_terms_days: fallbackSnapshot.payment_terms_days ?? 30,
        billing_address: fallbackSnapshot.billing_address || null
      };
    }

    throw new BadRequestError(
      'Unable to verify customer details. Provide customerSnapshot.customer_name or connect Customers Service.'
    );
  }

  async fetchProductSnapshot(productId, { authorization, organizationId, correlationId }) {
    if (!productId || !authorization || !config.products?.url) {
      return null;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const resp = await fetch(`${config.products.url}/api/v1/products/${productId}`, {
        method: 'GET',
        headers: {
          Authorization: authorization,
          'x-organization-id': organizationId,
          ...(correlationId ? { 'x-correlation-id': correlationId } : {})
        },
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (resp.ok) {
        const json = await resp.json();
        return json?.data || null;
      }
      if (resp.status === 404) {
        throw new BadRequestError(`Product '${productId}' not found in this organization`);
      }
    } catch (err) {
      if (err instanceof BadRequestError) throw err;
    }

    return null;
  }
}

export const upstreamClientService = new UpstreamClientService();
