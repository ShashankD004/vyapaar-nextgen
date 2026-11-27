/**
 * Base API client for Vyapaar NextGEN Frontend
 */

const API_BASE_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000';

async function parseJsonOrThrow(res) {
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error?.message || payload.message || `HTTP ${res.status}`);
  }
  return payload;
}

export async function fetchGatewayHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Gateway returned HTTP ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    return {
      status: 'offline',
      error: err.message
    };
  }
}

/**
 * Fetch effective permissions for active organization context
 */
export async function fetchMyPermissions(token, organizationId) {
  const response = await fetch(`${API_BASE_URL}/api/v1/access-control/me/permissions`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Organization-Id': organizationId
    }
  });

  return parseJsonOrThrow(response);
}

export async function fetchMyEffectiveAccess(token, organizationId) {
  const response = await fetch(`${API_BASE_URL}/api/v1/access-control/me/effective-access`, {
    method: 'GET',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function fetchRoles(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/access-control/roles${query ? `?${query}` : ''}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function fetchRoleById(roleId, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/roles/${roleId}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function createCustomRole(data, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/roles`;
  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(response);
}

export async function updateRole(roleId, data, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/roles/${roleId}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(response);
}

export async function replaceRolePermissions(roleId, permissions, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/roles/${roleId}/permissions`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ permissions })
  });
  return parseJsonOrThrow(response);
}

export async function archiveRole(roleId, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/roles/${roleId}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function fetchAllPermissions(token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/permissions`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function fetchOrganizationMembersWithRoles(token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/assignments/members`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function fetchUserRoles(userId, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/users/${userId}/roles`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function assignUserRole(data, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/assignments`;
  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(response);
}

export async function revokeUserRole(assignmentId, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/assignments/${assignmentId}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(response);
}

export async function replaceUserRoles(userId, roleIds, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/access-control/users/${userId}/roles`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ roleIds })
  });
  return parseJsonOrThrow(response);
}

/* =====================================================================
   CUSTOMERS MICROSERVICE API CLIENT
   ===================================================================== */

function getHeaders(token, organizationId) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (organizationId) {
    headers['X-Organization-Id'] = organizationId;
  }
  return headers;
}

export async function fetchCustomerDashboardStats(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/stats/dashboard`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomers(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.status) query.set('status', params.status);
  if (params.customer_type) query.set('customerType', params.customer_type);
  if (params.customerType) query.set('customerType', params.customerType);
  if (params.category) query.set('category', params.category);
  if (params.industry) query.set('industry', params.industry);
  if (params.hasGstin !== undefined) query.set('hasGstin', String(params.hasGstin));
  if (params.tagId) query.set('tagId', params.tagId);
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);
  if (params.sortBy) query.set('sortBy', params.sortBy);
  if (params.sortOrder) query.set('sortOrder', params.sortOrder);

  const qs = query.toString();
  const url = `${API_BASE_URL}/api/v1/customers${qs ? `?${qs}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchCustomer(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createCustomer(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateCustomer(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${id}`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function archiveCustomer(id, reason, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${id}/archive`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function restoreCustomer(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${id}/restore`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomerCreditTerms(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${id}/credit-terms`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function updateCustomerCreditTerms(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${id}/credit-terms`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function checkCustomerDuplicates(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/duplicates/check`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function bulkCreateCustomers(customers, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/bulk`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ customers })
  });
  return parseJsonOrThrow(res);
}

export async function addCustomerContact(customerId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/contacts`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateCustomerContact(customerId, contactId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/contacts/${contactId}`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function setPrimaryCustomerContact(customerId, contactId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/contacts/${contactId}/primary`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function deleteCustomerContact(customerId, contactId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/contacts/${contactId}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function addCustomerAddress(customerId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/addresses`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateCustomerAddress(customerId, addressId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/addresses/${addressId}`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function setDefaultCustomerAddress(customerId, addressId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/addresses/${addressId}/default`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function deleteCustomerAddress(customerId, addressId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/addresses/${addressId}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomerNotes(customerId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/notes`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function addCustomerNote(customerId, noteText, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/notes`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ note: noteText })
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomerActivity(customerId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/activity`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomerTags(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/tags`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createCustomerTag(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/tags`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function assignCustomerTags(customerId, tagIds, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/tags`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ tagIds })
  });
  return parseJsonOrThrow(res);
}

export async function removeCustomerTag(customerId, tagId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customers/${customerId}/tags/${tagId}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

// ============================================================================
// Products Service APIs (Module 6)
// ============================================================================

export async function fetchProductStats(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/stats`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProducts(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      query.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/products?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProductById(productId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createProduct(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateProduct(productId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function archiveProduct(productId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}/archive`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function restoreProduct(productId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}/restore`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function checkProductDuplicates(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      query.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/products/duplicates?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProductPriceHistory(productId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}/price-history`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProductActivity(productId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}/activity`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProductCategories(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/categories`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createProductCategory(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/categories`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function deleteProductCategory(categoryId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/categories/${categoryId}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProductUnits(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/units`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createProductUnit(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/units`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchProductTaxCategories(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/tax-categories`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createProductTaxCategory(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/tax-categories`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function previewProductImport(items, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/import/preview`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ items })
  });
  return parseJsonOrThrow(res);
}

export async function executeProductImport(items, duplicateStrategy = 'reject_duplicates', token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/import`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ items, duplicateStrategy })
  });
  return parseJsonOrThrow(res);
}

export async function exportProducts(params = {}, format = 'json', token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      query.append(k, String(v));
    }
  });
  query.set('format', format);
  const res = await fetch(`${API_BASE_URL}/api/v1/products/export?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

// ============================================================================
// Invoices Service APIs (Module 7)
// ============================================================================

export async function fetchInvoiceStats(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/stats`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchInvoices(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      query.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchInvoiceById(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createInvoiceDraft(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateInvoiceDraft(invoiceId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function issueInvoice(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/issue`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function voidInvoice(invoiceId, reason, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/void`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function reviseInvoice(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/revise`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function downloadInvoicePdf(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/pdf`, {
    headers: getHeaders(token, organizationId)
  });
  if (!res.ok) {
    throw new Error('Failed to download invoice PDF');
  }
  return res.blob();
}

export async function fetchInvoiceActivity(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/activity`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchInvoiceHistory(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/history`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function previewInvoice(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}/preview`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function deleteInvoiceDraft(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/${invoiceId}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchInvoiceNumberingConfig(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/numbering-config`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function updateInvoiceNumberingConfig(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/invoices/numbering-config`, {
    method: 'PUT',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

// ==========================================
// Payments API Endpoints (Module 8)
// ==========================================

export async function fetchPayments(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/payments${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchPaymentById(paymentId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/${paymentId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPaymentSummary(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/summary`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchUnallocatedPayments(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/payments/unallocated${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function recordPayment(data, idempotencyKey = null, token, organizationId) {
  const headers = getHeaders(token, organizationId);
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }
  const res = await fetch(`${API_BASE_URL}/api/v1/payments`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function allocatePayment(paymentId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/${paymentId}/allocations`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function reversePaymentAllocation(allocationId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/allocations/${allocationId}/reverse`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function reversePayment(paymentId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/${paymentId}/reverse`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function refundPayment(paymentId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/${paymentId}/refund`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPaymentReceipt(paymentId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/${paymentId}/receipt`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomerPaymentHistory(customerId, params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/payments/customers/${customerId}${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchInvoicePaymentHistory(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/invoices/${invoiceId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

// ============================================================================
// Reconciliation Service APIs (Module 9)
// ============================================================================

export async function fetchReconciliationStats(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/reports/summary`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchBankAccounts(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/bank-accounts${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createBankAccount(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/bank-accounts`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateBankAccount(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/bank-accounts/${id}`, {
    method: 'PUT',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateBankAccountStatus(id, status, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/bank-accounts/${id}/status`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ status })
  });
  return parseJsonOrThrow(res);
}

export async function inspectStatement(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/statements/inspect`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function uploadStatement(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/statements/upload`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchStatements(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/statements${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchStatementById(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/statements/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchStatementTransactions(id, params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/statements/${id}/transactions${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchStatementImportSummary(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/statements/${id}/import-summary`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchMatchCandidates(transactionId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/matches/candidates/${transactionId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createManualMatch(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/matches/manual`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function runAutoMatching(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/matches/auto`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function approveMatch(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/matches/${id}/approve`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function reverseMatch(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/matches/${id}/reverse`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchSessions(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/sessions${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createSession(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/sessions`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function completeSession(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/sessions/${id}/complete`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function approveSession(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/sessions/${id}/approve`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchExceptions(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/exceptions${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function resolveException(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reconciliation/exceptions/${id}/resolve`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchUnmatchedTransactionsReport(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/reports/unmatched-transactions${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchDiscrepanciesReport(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/reconciliation/reports/discrepancies${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

// ==========================================
// Collections Microservice API Endpoints
// ==========================================

export async function fetchCollectionsDashboard(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/dashboard`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchReceivablesAging(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/collections/aging${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchCollectionCases(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/collections/cases${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchCollectionCase(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createCollectionCase(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function assignCollectorToCase(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${id}/assign`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateCaseStatus(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${id}/status`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateCasePriority(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${id}/priority`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function closeCollectionCase(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${id}/close`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCaseActivities(caseId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${caseId}/activities`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function logCaseActivity(caseId, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/cases/${caseId}/activities`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCollectionTasks(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/collections/tasks${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createCollectionTask(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/tasks`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function completeCollectionTask(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/tasks/${id}/complete`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function cancelCollectionTask(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/tasks/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPaymentPromises(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/collections/promises${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createPaymentPromise(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/promises`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function cancelPaymentPromise(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/promises/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCollectionDisputes(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/collections/disputes${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createCollectionDispute(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/disputes`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function resolveCollectionDispute(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/disputes/${id}/resolve`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCollectionRules(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/collections/rules${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createCollectionRule(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/rules`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function executeCollectionRule(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/collections/rules/${id}/execute`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

/* =====================================================================
   COMMUNICATIONS MICROSERVICE API CLIENT (Module 11)
   ===================================================================== */

export async function fetchCommunicationsDashboard(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/dashboard`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCommunicationMessages(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/communications/messages${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchCommunicationMessage(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/messages/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function sendCommunicationMessage(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/messages`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function cancelCommunicationMessage(id, reason, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/messages/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function fetchCommunicationTemplates(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/communications/templates${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function createCommunicationTemplate(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/templates`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function updateCommunicationTemplate(id, data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/templates/${id}`, {
    method: 'PUT',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCustomerPreferences(customerId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/preferences/${customerId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function updateCustomerPreferences(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/communications/preferences`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

/* =====================================================================
   INTELLIGENCE MICROSERVICE API CLIENT (Module 12)
   ===================================================================== */

export async function fetchIntelligenceDashboard(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/intelligence/dashboard`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchRiskAssessments(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/intelligence/risk${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function assessInvoiceRisk(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/intelligence/risk`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ invoiceId })
  });
  return parseJsonOrThrow(res);
}

export async function fetchRecoveryForecast(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/intelligence/forecasts${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function simulateRecoveryScenario(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/intelligence/forecasts/simulate`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function fetchRecommendations(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/intelligence/recommendations${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function actOnRecommendation(id, action, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/intelligence/recommendations/${id}/action`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ action })
  });
  return parseJsonOrThrow(res);
}

export async function askCopilot(message, conversationId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/intelligence/copilot/inquire`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ message, conversationId })
  });
  return parseJsonOrThrow(res);
}

// ==========================================
// Module 13 — Audit Microservice APIs
// ==========================================

export async function fetchAuditEvents(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/audit/events${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchAuditEventDetail(id, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/audit/events/${id}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchAuditDashboard(token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/audit/dashboard`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function verifyAuditIntegrity(params = {}, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/audit/integrity/verify`;
  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(params)
  });
  return parseJsonOrThrow(res);
}

export async function fetchAuditCheckpoints(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/audit/integrity/checkpoints${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function exportAuditTrail(data = {}, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/audit/export`;
  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return res;
}

// ==========================================
// Module 14 — Notifications Microservice APIs
// ==========================================

export async function fetchNotifications(params = {}, token, organizationId) {
  const query = new URLSearchParams(params).toString();
  const url = `${API_BASE_URL}/api/v1/notifications${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function fetchUnreadNotificationCount(token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/notifications/unread-count`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function markNotificationRead(id, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/notifications/${id}/read`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function markAllNotificationsRead(token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/notifications/mark-all-read`;
  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function archiveNotification(id, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/notifications/${id}/archive`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchNotificationPreferences(token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/notifications/preferences`;
  const res = await fetch(url, { headers: getHeaders(token, organizationId) });
  return parseJsonOrThrow(res);
}

export async function updateNotificationPreferences(data = {}, token, organizationId) {
  const url = `${API_BASE_URL}/api/v1/notifications/preferences`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

// ============================================================================
// Credit Notes Service APIs (Module 17)
// ============================================================================

export async function fetchCreditNoteStats(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/stats`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCreditNotes(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCreditNoteById(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchInvoiceCreditEligibility(invoiceId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/invoice/${invoiceId}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createCreditNote(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function submitCreditNote(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/submit`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function approveCreditNote(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/approve`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function rejectCreditNote(id, reason, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/reject`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function issueCreditNote(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/issue`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function applyCreditNote(id, data = {}, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/apply`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function voidCreditNote(id, reason, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/void`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function downloadCreditNotePdf(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/credit-notes/${id}/pdf`, {
    headers: getHeaders(token, organizationId)
  });
  if (!res.ok) throw new Error('Failed to download credit note PDF');
  return res.blob();
}

// ============================================================================
// Exports Service APIs (Module 18)
// ============================================================================

export async function fetchExportTemplates(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/exports/templates`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchExportStats(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/exports/stats`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchExportJobs(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/exports?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchExportJobById(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/exports/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createExportJob(data, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/exports`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(data)
  });
  return parseJsonOrThrow(res);
}

export async function cancelExportJob(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/exports/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function downloadExportFile(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/exports/${id}/download`, {
    headers: getHeaders(token, organizationId)
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to download export file');
  }
  return res.blob();
}

// ============================================================
// Module 19 — Reporting Service APIs
// ============================================================

export async function fetchReportCatalogue(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/reports?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchReportDefinition(reportCode, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/${reportCode}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function runReport(reportCode, payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/${reportCode}/run`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function fetchReportExecutions(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/executions?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchReportExecutionById(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/executions/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function cancelReportExecution(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/executions/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function downloadReportFile(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/executions/${id}/download`, {
    headers: getHeaders(token, organizationId)
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to download report file');
  }
  return res.blob();
}

export async function fetchReportSchedules(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/schedules`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createReportSchedule(payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/schedules`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function updateReportSchedule(id, payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/schedules/${id}`, {
    method: 'PATCH',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function deleteReportSchedule(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reports/schedules/${id}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

// ============================================================
// Module 20 — Workflow Service APIs
// ============================================================

export async function fetchWorkflowSummary(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/summary`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchWorkflowDefinitions(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/definitions?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createWorkflowDefinition(payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/definitions`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function fetchWorkflowInstances(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/instances?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchWorkflowInstanceById(id, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/instances/${id}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function startWorkflowInstance(payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/instances`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function cancelWorkflowInstance(id, reason, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/instances/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function fetchMyWorkflowTasks(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/tasks/my`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function approveWorkflowTask(taskId, comment, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/tasks/${taskId}/approve`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ comment })
  });
  return parseJsonOrThrow(res);
}

export async function rejectWorkflowTask(taskId, comment, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/tasks/${taskId}/reject`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ comment })
  });
  return parseJsonOrThrow(res);
}

export async function requestChangesWorkflowTask(taskId, comment, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/tasks/${taskId}/request-changes`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ comment })
  });
  return parseJsonOrThrow(res);
}

export async function reassignWorkflowTask(taskId, payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/tasks/${taskId}/reassign`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function escalateOverdueWorkflowTasks(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/workflows/escalate-overdue`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

// ============================================================
// Module 21 — File Storage Service APIs
// ============================================================

export async function fetchStorageSummary(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/files/summary`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchFiles(params = {}, token, organizationId) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  const res = await fetch(`${API_BASE_URL}/api/v1/files?${query.toString()}`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function uploadFileToStorage(payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/files/upload`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function verifyFileIntegrity(fileId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/files/${fileId}/verify-integrity`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function deleteStoredFile(fileId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/files/${fileId}`, {
    method: 'DELETE',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function downloadStoredFile(fileId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/files/${fileId}/download`, {
    headers: getHeaders(token, organizationId)
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to download file');
  }
  return res.blob();
}

// ============================================================
// Module 22 — Subscriptions Service APIs
// ============================================================

export async function fetchSubscriptionPlans(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/plans`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchCurrentSubscription(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/current`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function createSubscription(payload, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function upgradeSubscription(subscriptionId, planCode, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/${subscriptionId}/upgrade`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ planCode })
  });
  return parseJsonOrThrow(res);
}

export async function downgradeSubscription(subscriptionId, planCode, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/${subscriptionId}/downgrade`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ planCode })
  });
  return parseJsonOrThrow(res);
}

export async function cancelSubscription(subscriptionId, immediate, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/${subscriptionId}/cancel`, {
    method: 'POST',
    headers: getHeaders(token, organizationId),
    body: JSON.stringify({ immediate })
  });
  return parseJsonOrThrow(res);
}

export async function reactivateSubscription(subscriptionId, token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/${subscriptionId}/reactivate`, {
    method: 'POST',
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchSubscriptionEntitlements(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/entitlements`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchSubscriptionUsage(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/usage`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

export async function fetchSubscriptionBillingHistory(token, organizationId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscriptions/billing-history`, {
    headers: getHeaders(token, organizationId)
  });
  return parseJsonOrThrow(res);
}

// ============================================================
// Module 23 — Platform Admin Service APIs
// ============================================================

export async function fetchPlatformOverview(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/analytics/overview`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformOrganizations(q = '', token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/organizations?q=${encodeURIComponent(q)}`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function suspendPlatformOrganization(orgId, reason, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/organizations/${orgId}/suspend`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function reactivatePlatformOrganization(orgId, reason, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/organizations/${orgId}/reactivate`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify({ reason })
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformFeatureFlags(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/feature-flags`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function upsertPlatformFeatureFlag(payload, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/feature-flags`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformConfigurations(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/configuration`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformOperationsHealth(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/operations/services`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformSupportCases(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/support-cases`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function createPlatformSupportCase(payload, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/support-cases`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformBreakGlassRequests(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/break-glass/requests`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function approvePlatformBreakGlass(id, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/break-glass/requests/${id}/approve`, {
    method: 'POST',
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

export async function fetchPlatformSecurityIncidents(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/platform-admin/security/incidents`, {
    headers: getHeaders(token)
  });
  return parseJsonOrThrow(res);
}

