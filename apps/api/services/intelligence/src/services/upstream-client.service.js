import { logger } from '@vyapaar/shared';

// In-memory mock store for standalone test execution
const mockInvoicesStore = new Map();
const mockCustomersStore = new Map();
const mockPaymentsStore = new Map();
const mockCollectionsStore = new Map();

export const UpstreamClientService = {
  // Allow test fixtures to seed upstream data
  seedMockInvoice(organizationId, invoice) {
    const list = mockInvoicesStore.get(organizationId) || [];
    list.push(invoice);
    mockInvoicesStore.set(organizationId, list);
  },

  seedMockCustomer(organizationId, customer) {
    const list = mockCustomersStore.get(organizationId) || [];
    list.push(customer);
    mockCustomersStore.set(organizationId, list);
  },

  seedMockPromise(organizationId, promise) {
    const list = mockCollectionsStore.get(organizationId) || [];
    list.push(promise);
    mockCollectionsStore.set(organizationId, list);
  },

  clearMocks() {
    mockInvoicesStore.clear();
    mockCustomersStore.clear();
    mockPaymentsStore.clear();
    mockCollectionsStore.clear();
  },

  async fetchInvoices(organizationId) {
    return mockInvoicesStore.get(organizationId) || [];
  },

  async fetchInvoiceById(organizationId, invoiceId) {
    const list = mockInvoicesStore.get(organizationId) || [];
    return list.find((i) => i.id === invoiceId) || null;
  },

  async fetchCustomerById(organizationId, customerId) {
    const list = mockCustomersStore.get(organizationId) || [];
    return list.find((c) => c.id === customerId) || null;
  },

  async fetchPromises(organizationId) {
    return mockCollectionsStore.get(organizationId) || [];
  },

  async fetchDisputes(organizationId) {
    return [];
  }
};
