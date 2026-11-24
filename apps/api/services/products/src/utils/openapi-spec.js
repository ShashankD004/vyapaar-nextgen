export const productOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN Products & Service Catalogue API',
    version: '1.0.0',
    description:
      'Multi-tenant Product & Service Catalogue Management Microservice supporting SKUs, categories, units of measurement, GST tax categories, HSN/SAC classification, price history, duplicate detection, and CloudEvents outbox publishing.'
  },
  servers: [
    { url: '/api/v1/products', description: 'Products Service via Gateway' },
    { url: 'http://localhost:4005/api/v1/products', description: 'Direct Products Service' }
  ],
  paths: {
    '/': {
      get: { summary: 'List products and services with search, filters, sorting, and pagination' },
      post: { summary: 'Create a product or service item with auto/explicit SKU and initial price history' }
    },
    '/stats': {
      get: { summary: 'Get real catalog summary counts for the organization' }
    },
    '/export': {
      get: { summary: 'Export catalog items as CSV or JSON with tenant filtering' }
    },
    '/import/preview': {
      post: { summary: 'Preview and validate bulk catalog rows, detect intra-batch and database duplicate SKUs' }
    },
    '/import': {
      post: { summary: 'Execute bulk catalog import with configurable duplicate strategies (reject, skip, update)' }
    },
    '/duplicates': {
      get: { summary: 'Check candidate SKU, name, and HSN/SAC for duplicates within organization' },
      post: { summary: 'Check candidate SKU, name, and HSN/SAC for duplicates within organization' }
    },
    '/bulk': {
      post: { summary: 'Batch create up to 100 catalog items idempotently by SKU' }
    },
    '/categories': {
      get: { summary: 'List product categories and subcategories for the organization' },
      post: { summary: 'Create a product category or subcategory' }
    },
    '/categories/{categoryId}': {
      patch: { summary: 'Update a product category or parent hierarchy' },
      delete: { summary: 'Delete an unused product category' }
    },
    '/units': {
      get: { summary: 'List global system units and organization custom units' },
      post: { summary: 'Create an organization custom unit of measurement' }
    },
    '/tax-categories': {
      get: { summary: 'List default GST slabs and organization custom tax categories' },
      post: { summary: 'Create an organization custom tax category' }
    },
    '/{id}': {
      get: { summary: 'Get full product details (purchase_cost gated by products.cost.read)' },
      patch: { summary: 'Update product metadata or pricing with immutable price history audit' }
    },
    '/{id}/archive': {
      post: { summary: 'Archive a product (preserve referential integrity for historical invoices)' }
    },
    '/{id}/restore': {
      post: { summary: 'Restore an archived product back to active catalog' }
    },
    '/{id}/price-history': {
      get: { summary: 'Get chronological selling price and cost history (cost fields gated)' }
    },
    '/{id}/activity': {
      get: { summary: 'Get product lifecycle activity timeline' }
    }
  }
};
