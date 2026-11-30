import React from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { RootLayout } from '../layouts/RootLayout.jsx';
import { ExecutiveDashboard } from '../pages/ExecutiveDashboard.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { CustomersPage } from '../features/customers/index.js';
import { ProductsPage } from '../features/products/index.js';
import { InvoicesPage } from '../features/invoices/index.js';
import { CreditNotesPage } from '../features/credit-notes/index.js';
import { ExportsPage } from '../features/exports/index.js';
import { ReportingPage } from '../features/reporting/index.js';
import { WorkflowsPage } from '../features/workflow/index.js';
import { FileStoragePage } from '../features/file-storage/index.js';
import { SubscriptionsPage } from '../features/subscriptions/index.js';
import { PlatformAdminPage } from '../features/platform-admin/index.js';
import { PaymentsPage } from '../features/payments/index.js';
import { ReconciliationPage } from '../features/reconciliation/index.js';
import { CollectionsPage } from '../features/collections/index.js';
import { CommunicationsPage } from '../features/communications/index.js';
import { IntelligencePage } from '../features/intelligence/index.js';
import { AuditPage } from '../features/audit/index.js';
import { NotificationsPage } from '../features/notifications/index.js';
import { RolesPermissionsPage, AccessDeniedPage } from '../features/access-control/index.js';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <ExecutiveDashboard />
      },
      {
        path: 'login',
        element: <LoginPage />
      },
      {
        path: 'customers',
        element: <CustomersPage />
      },
      {
        path: 'customers/:id',
        element: <CustomersPage />
      },
      {
        path: 'products',
        element: <ProductsPage />
      },
      {
        path: 'products/:id',
        element: <ProductsPage />
      },
      {
        path: 'invoices',
        element: <InvoicesPage />
      },
      {
        path: 'invoices/:id',
        element: <InvoicesPage />
      },
      {
        path: 'credit-notes',
        element: <CreditNotesPage />
      },
      {
        path: 'credit-notes/:id',
        element: <CreditNotesPage />
      },
      {
        path: 'exports',
        element: <ExportsPage />
      },
      {
        path: 'exports/:id',
        element: <ExportsPage />
      },
      {
        path: 'reports',
        element: <ReportingPage />
      },
      {
        path: 'reports/:id',
        element: <ReportingPage />
      },
      {
        path: 'workflows',
        element: <WorkflowsPage />
      },
      {
        path: 'workflows/:id',
        element: <WorkflowsPage />
      },
      {
        path: 'files',
        element: <FileStoragePage />
      },
      {
        path: 'files/:id',
        element: <FileStoragePage />
      },
      {
        path: 'subscriptions',
        element: <SubscriptionsPage />
      },
      {
        path: 'platform-admin/*',
        element: <PlatformAdminPage />
      },
      {
        path: 'payments',
        element: <PaymentsPage />
      },
      {
        path: 'payments/:id',
        element: <PaymentsPage />
      },
      {
        path: 'reconciliation',
        element: <ReconciliationPage />
      },
      {
        path: 'reconciliation/:id',
        element: <ReconciliationPage />
      },
      {
        path: 'collections',
        element: <CollectionsPage />
      },
      {
        path: 'collections/:id',
        element: <CollectionsPage />
      },
      {
        path: 'communications',
        element: <CommunicationsPage />
      },
      {
        path: 'communications/:id',
        element: <CommunicationsPage />
      },
      {
        path: 'intelligence',
        element: <IntelligencePage />
      },
      {
        path: 'intelligence/:id',
        element: <IntelligencePage />
      },
      {
        path: 'audit',
        element: <AuditPage />
      },
      {
        path: 'audit/:id',
        element: <AuditPage />
      },
      {
        path: 'notifications',
        element: <NotificationsPage />
      },
      {
        path: 'notifications/:id',
        element: <NotificationsPage />
      },
      {
        path: 'access-control',
        element: <RolesPermissionsPage />
      },
      {
        path: 'access-denied',
        element: <AccessDeniedPage />
      }
    ]
  }
]);
