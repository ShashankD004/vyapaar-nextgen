/**
 * Internal Microservices Registry Configuration
 * Defines target internal URLs, timeouts, and readiness endpoints for microservice routing.
 * In Module 2, Auth Service is active.
 */

export const SERVICE_REGISTRY = Object.freeze({
  auth: {
    name: 'auth-service',
    url: process.env.AUTH_SERVICE_URL || 'http://localhost:4001',
    timeoutMs: parseInt(process.env.AUTH_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/auth',
    enabled: true
  },
  organizations: {
    name: 'organization-service',
    url: process.env.ORG_SERVICE_URL || 'http://localhost:4002',
    timeoutMs: parseInt(process.env.ORG_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/organizations',
    enabled: true
  },
  accessControl: {
    name: 'access-control-service',
    url: process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003',
    timeoutMs: parseInt(process.env.ACCESS_CONTROL_TIMEOUT_MS || '3000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/access-control',
    enabled: true
  },
  customers: {
    name: 'customer-service',
    url: process.env.CUSTOMERS_SERVICE_URL || process.env.CUSTOMER_SERVICE_URL || 'http://localhost:4004',
    timeoutMs: parseInt(process.env.CUSTOMERS_TIMEOUT_MS || process.env.CUSTOMER_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/customers',
    enabled: true
  },
  products: {
    name: 'products-service',
    url: process.env.PRODUCTS_SERVICE_URL || process.env.CATALOG_SERVICE_URL || 'http://localhost:4005',
    timeoutMs: parseInt(process.env.PRODUCTS_TIMEOUT_MS || process.env.CATALOG_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/products',
    enabled: true
  },
  invoices: {
    name: 'invoice-service',
    url: process.env.INVOICE_SERVICE_URL || 'http://localhost:4006',
    timeoutMs: parseInt(process.env.INVOICE_TIMEOUT_MS || '8000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/invoices',
    enabled: false
  },
  payments: {
    name: 'payment-service',
    url: process.env.PAYMENT_SERVICE_URL || 'http://localhost:4007',
    timeoutMs: parseInt(process.env.PAYMENT_TIMEOUT_MS || '10000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/payments',
    enabled: false
  },
  creditNotes: {
    name: 'credit-note-service',
    url: process.env.CREDIT_NOTE_SERVICE_URL || 'http://localhost:4008',
    timeoutMs: parseInt(process.env.CREDIT_NOTE_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/credit-notes',
    enabled: false
  },
  reconciliation: {
    name: 'reconciliation-service',
    url: process.env.RECONCILIATION_SERVICE_URL || 'http://localhost:4009',
    timeoutMs: parseInt(process.env.RECONCILIATION_TIMEOUT_MS || '10000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/reconciliation',
    enabled: false
  },
  collections: {
    name: 'collections-service',
    url: process.env.COLLECTIONS_SERVICE_URL || 'http://localhost:4010',
    timeoutMs: parseInt(process.env.COLLECTIONS_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/collections',
    enabled: false
  },
  communications: {
    name: 'communications-service',
    url: process.env.COMMUNICATIONS_SERVICE_URL || 'http://localhost:4011',
    timeoutMs: parseInt(process.env.COMMUNICATIONS_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/communications',
    enabled: false
  },
  intelligence: {
    name: 'intelligence-service',
    url: process.env.INTELLIGENCE_SERVICE_URL || 'http://localhost:4012',
    timeoutMs: parseInt(process.env.INTELLIGENCE_TIMEOUT_MS || '15000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/intelligence',
    enabled: false
  },
  forecasting: {
    name: 'forecasting-service',
    url: process.env.FORECASTING_SERVICE_URL || 'http://localhost:4013',
    timeoutMs: parseInt(process.env.FORECASTING_TIMEOUT_MS || '15000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/forecasting',
    enabled: false
  },
  imports: {
    name: 'import-service',
    url: process.env.IMPORT_SERVICE_URL || 'http://localhost:4014',
    timeoutMs: parseInt(process.env.IMPORT_TIMEOUT_MS || '30000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/imports',
    enabled: false
  },
  exports: {
    name: 'export-service',
    url: process.env.EXPORT_SERVICE_URL || 'http://localhost:4015',
    timeoutMs: parseInt(process.env.EXPORT_TIMEOUT_MS || '30000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/exports',
    enabled: false
  },
  analytics: {
    name: 'analytics-service',
    url: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:4016',
    timeoutMs: parseInt(process.env.ANALYTICS_TIMEOUT_MS || '10000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/analytics',
    enabled: false
  },
  reporting: {
    name: 'reporting-service',
    url: process.env.REPORTING_SERVICE_URL || 'http://localhost:4017',
    timeoutMs: parseInt(process.env.REPORTING_TIMEOUT_MS || '15000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/reporting',
    enabled: false
  },
  audit: {
    name: 'audit-service',
    url: process.env.AUDIT_SERVICE_URL || 'http://localhost:4018',
    timeoutMs: parseInt(process.env.AUDIT_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/audit',
    enabled: false
  },
  notifications: {
    name: 'notification-service',
    url: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4019',
    timeoutMs: parseInt(process.env.NOTIFICATION_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/notifications',
    enabled: false
  },
  workflow: {
    name: 'workflow-service',
    url: process.env.WORKFLOW_SERVICE_URL || 'http://localhost:4020',
    timeoutMs: parseInt(process.env.WORKFLOW_TIMEOUT_MS || '10000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/workflow',
    enabled: false
  },
  fileStorage: {
    name: 'storage-service',
    url: process.env.STORAGE_SERVICE_URL || 'http://localhost:4021',
    timeoutMs: parseInt(process.env.STORAGE_TIMEOUT_MS || '15000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/storage',
    enabled: false
  },
  subscriptions: {
    name: 'subscription-service',
    url: process.env.SUBSCRIPTION_SERVICE_URL || 'http://localhost:4022',
    timeoutMs: parseInt(process.env.SUBSCRIPTION_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/subscriptions',
    enabled: false
  },
  platformAdmin: {
    name: 'platform-admin-service',
    url: process.env.PLATFORM_ADMIN_SERVICE_URL || 'http://localhost:4023',
    timeoutMs: parseInt(process.env.PLATFORM_ADMIN_TIMEOUT_MS || '5000', 10),
    healthPath: '/health',
    routePrefix: '/api/v1/admin',
    enabled: false
  }
});
