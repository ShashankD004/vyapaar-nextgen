import { Router } from 'express';
import { SERVICE_REGISTRY } from '../config/services.js';
import { createServiceProxy } from '../services/service-proxy.js';

export const apiV1Router = Router();

/**
 * GET /api/v1
 * Returns API v1 directory and metadata.
 */
apiV1Router.get('/', (req, res) => {
  // Only surface services that are actually enabled/registered
  const activeServices = Object.values(SERVICE_REGISTRY)
    .filter((svc) => svc.enabled)
    .map((svc) => ({
      name: svc.name,
      prefix: svc.routePrefix
    }));

  res.status(200).json({
    name: 'Vyapaar NextGEN API',
    version: 'v1',
    status: 'operational',
    documentation: '/api/v1/docs',
    correlationId: req.correlationId,
    activeServicesCount: activeServices.length,
    services: activeServices,
    note: 'Module 14: API Gateway active with Auth, Organizations, Access Control, Customers, Products, Invoices, Payments, Reconciliation, Collections, Communications, Intelligence, Audit, and Notifications Services registered.'
  });
});

// Forward /api/v1/auth/* requests to Auth Microservice
if (SERVICE_REGISTRY.auth.enabled) {
  apiV1Router.use('/auth', createServiceProxy(SERVICE_REGISTRY.auth));
}

// Forward /api/v1/organizations/* and /api/v1/invitations/* requests to Organizations Microservice
if (SERVICE_REGISTRY.organizations.enabled) {
  apiV1Router.use('/organizations', createServiceProxy(SERVICE_REGISTRY.organizations));
  apiV1Router.use('/invitations', createServiceProxy(SERVICE_REGISTRY.organizations));
}

// Forward /api/v1/access-control/* requests to Access Control Microservice
if (SERVICE_REGISTRY.accessControl.enabled) {
  apiV1Router.use('/access-control', createServiceProxy(SERVICE_REGISTRY.accessControl));
}

// Forward /api/v1/customers/* requests to Customers Microservice
if (SERVICE_REGISTRY.customers.enabled) {
  apiV1Router.use('/customers', createServiceProxy(SERVICE_REGISTRY.customers));
}

// Forward /api/v1/products/* requests to Products Microservice
if (SERVICE_REGISTRY.products.enabled) {
  apiV1Router.use('/products', createServiceProxy(SERVICE_REGISTRY.products));
}

// Forward /api/v1/invoices/* requests to Invoices Microservice
if (SERVICE_REGISTRY.invoices.enabled) {
  apiV1Router.use('/invoices', createServiceProxy(SERVICE_REGISTRY.invoices));
}

// Forward /api/v1/payments/* requests to Payments Microservice
if (SERVICE_REGISTRY.payments.enabled) {
  apiV1Router.use('/payments', createServiceProxy(SERVICE_REGISTRY.payments));
}

// Forward /api/v1/reconciliation/* requests to Reconciliation Microservice
if (SERVICE_REGISTRY.reconciliation.enabled) {
  apiV1Router.use('/reconciliation', createServiceProxy(SERVICE_REGISTRY.reconciliation));
}

// Forward /api/v1/collections/* requests to Collections Microservice
if (SERVICE_REGISTRY.collections.enabled) {
  apiV1Router.use('/collections', createServiceProxy(SERVICE_REGISTRY.collections));
}

// Forward /api/v1/communications/* requests to Communications Microservice
if (SERVICE_REGISTRY.communications.enabled) {
  apiV1Router.use('/communications', createServiceProxy(SERVICE_REGISTRY.communications));
}

// Forward /api/v1/intelligence/* requests to Intelligence Microservice
if (SERVICE_REGISTRY.intelligence.enabled) {
  apiV1Router.use('/intelligence', createServiceProxy(SERVICE_REGISTRY.intelligence));
}

// Forward /api/v1/audit/* requests to Audit Microservice
if (SERVICE_REGISTRY.audit.enabled) {
  apiV1Router.use('/audit', createServiceProxy(SERVICE_REGISTRY.audit));
}

// Forward /api/v1/notifications/* requests to Notifications Microservice
if (SERVICE_REGISTRY.notifications.enabled) {
  apiV1Router.use('/notifications', createServiceProxy(SERVICE_REGISTRY.notifications));
}

// Forward /api/v1/credit-notes/* requests to Credit Notes Microservice
if (SERVICE_REGISTRY.creditNotes.enabled) {
  apiV1Router.use('/credit-notes', createServiceProxy(SERVICE_REGISTRY.creditNotes));
}

// Forward /api/v1/exports/* requests to Exports Microservice
if (SERVICE_REGISTRY.exports.enabled) {
  apiV1Router.use('/exports', createServiceProxy(SERVICE_REGISTRY.exports));
}

// Forward /api/v1/imports/* requests to Imports Microservice
if (SERVICE_REGISTRY.imports.enabled) {
  apiV1Router.use('/imports', createServiceProxy(SERVICE_REGISTRY.imports));
}

// Forward /api/v1/analytics/* requests to Analytics Microservice
if (SERVICE_REGISTRY.analytics.enabled) {
  apiV1Router.use('/analytics', createServiceProxy(SERVICE_REGISTRY.analytics));
}

// Forward /api/v1/forecasting/* requests to Forecasting Microservice
if (SERVICE_REGISTRY.forecasting.enabled) {
  apiV1Router.use('/forecasting', createServiceProxy(SERVICE_REGISTRY.forecasting));
}

// Forward /api/v1/reports/* and /api/v1/reporting/* requests to Reporting Microservice
if (SERVICE_REGISTRY.reporting.enabled) {
  apiV1Router.use('/reports', createServiceProxy(SERVICE_REGISTRY.reporting));
  apiV1Router.use('/reporting', createServiceProxy(SERVICE_REGISTRY.reporting));
}

// Forward /api/v1/workflows/* requests to Workflow Microservice
if (SERVICE_REGISTRY.workflow.enabled) {
  apiV1Router.use('/workflows', createServiceProxy(SERVICE_REGISTRY.workflow));
}

// Forward /api/v1/files/* and /api/v1/storage/* requests to File Storage Microservice
if (SERVICE_REGISTRY.fileStorage.enabled) {
  apiV1Router.use('/files', createServiceProxy(SERVICE_REGISTRY.fileStorage));
  apiV1Router.use('/storage', createServiceProxy(SERVICE_REGISTRY.fileStorage));
}

// Forward /api/v1/subscriptions/* requests to Subscriptions Microservice
if (SERVICE_REGISTRY.subscriptions.enabled) {
  apiV1Router.use('/subscriptions', createServiceProxy(SERVICE_REGISTRY.subscriptions));
}

// Forward /api/v1/admin/* and /api/v1/platform-admin/* requests to Platform Admin Microservice
if (SERVICE_REGISTRY.platformAdmin.enabled) {
  apiV1Router.use('/admin', createServiceProxy(SERVICE_REGISTRY.platformAdmin));
  apiV1Router.use('/platform-admin', createServiceProxy(SERVICE_REGISTRY.platformAdmin));
}
