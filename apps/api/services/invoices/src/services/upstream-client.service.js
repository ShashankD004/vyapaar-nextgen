import { BadRequestError, ServiceUnavailableError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Authorized synchronous HTTP integration client for fetching verified Customers & Products data.
 */
export class UpstreamClientService {
  async fetchCustomerSnapshot(
    customerId,
    { authorization, organizationId, correlationId, fallbackSnapshot }
  ) {
    let networkFailure = false;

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
            if (c.status === 'archived') {
              throw new BadRequestError(`Customer '${customerId}' is archived and cannot be billed`);
            }
            if (c.credit_status === 'blocked') {
              throw new BadRequestError(
                `Customer '${customerId}' is blocked under credit policy`
              );
            }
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
        } else if (resp.status === 404 || resp.status === 400 || resp.status === 403) {
          throw new BadRequestError(`Customer '${customerId}' not found in this organization`);
        } else {
          networkFailure = true;
        }
      } catch (err) {
        if (err instanceof BadRequestError) throw err;
        networkFailure = true;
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

    if (networkFailure) {
      throw new ServiceUnavailableError(
        'Customers Service unavailable and no explicit customer snapshot provided'
      );
    }

    throw new BadRequestError(
      'Unable to verify customer details. Provide customerSnapshot.customer_name or connect Customers Service.'
    );
  }

  async fetchProductSnapshot(
    productId,
    { authorization, organizationId, correlationId, requireIfOffline = false }
  ) {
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
        const prod = json?.data || null;
        if (prod && prod.status === 'archived') {
          throw new BadRequestError(`Product '${productId}' is archived and cannot be invoiced`);
        }
        return prod;
      }
      if (resp.status === 404 || resp.status === 400 || resp.status === 403) {
        throw new BadRequestError(`Product '${productId}' not found in this organization`);
      }
      if (requireIfOffline) {
        throw new ServiceUnavailableError('Products Service returned an unexpected error');
      }
    } catch (err) {
      if (err instanceof BadRequestError || err instanceof ServiceUnavailableError) throw err;
      if (requireIfOffline) {
        throw new ServiceUnavailableError('Products Service is unavailable to resolve product details');
      }
    }

    return null;
  }
}

export const upstreamClientService = new UpstreamClientService();
