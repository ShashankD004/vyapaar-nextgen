import { Router } from 'express';
import { paymentController } from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const paymentRoutes = Router();

// Apply authentication and tenant context to all payment routes
paymentRoutes.use(authenticate, organizationContext);

// Summary & KPI Stats
paymentRoutes.get(
  '/summary',
  requirePermission('payments.read'),
  paymentController.getDashboardSummary.bind(paymentController)
);
paymentRoutes.get(
  '/stats',
  requirePermission('payments.read'),
  paymentController.getDashboardSummary.bind(paymentController)
);

// Unallocated Payments (for fast reconciliation and allocation workflows)
paymentRoutes.get(
  '/unallocated',
  requirePermission('payments.read'),
  paymentController.listUnallocated.bind(paymentController)
);
paymentRoutes.get(
  '/reconciliation-candidates',
  requirePermission('payments.read'),
  paymentController.listUnallocated.bind(paymentController)
);

// Customer & Invoice Specific Histories
paymentRoutes.get(
  '/customers/:customerId',
  requirePermission(['payments.view_customer_history', 'payments.read']),
  paymentController.getCustomerPaymentHistory.bind(paymentController)
);
paymentRoutes.get(
  '/invoices/:invoiceId',
  requirePermission('payments.read'),
  paymentController.getInvoicePaymentHistory.bind(paymentController)
);

// Allocation Reversal
paymentRoutes.post(
  '/allocations/:id/reverse',
  requirePermission(['payments.reverse', 'payments.allocate']),
  paymentController.reverseAllocation.bind(paymentController)
);

// Primary Payment CRUD & Operations
paymentRoutes.post(
  '/',
  requirePermission(['payments.record', 'payments.create']),
  paymentController.recordPayment.bind(paymentController)
);
paymentRoutes.get(
  '/',
  requirePermission('payments.read'),
  paymentController.listPayments.bind(paymentController)
);

paymentRoutes.get(
  '/:id',
  requirePermission('payments.read'),
  paymentController.getPaymentById.bind(paymentController)
);
paymentRoutes.get(
  '/:id/receipt',
  requirePermission(['payments.export', 'payments.read']),
  paymentController.getPaymentReceipt.bind(paymentController)
);
paymentRoutes.get(
  '/:id/allocations',
  requirePermission('payments.read'),
  paymentController.getPaymentAllocations.bind(paymentController)
);
paymentRoutes.get(
  '/:id/history',
  requirePermission('payments.read'),
  paymentController.getPaymentById.bind(paymentController)
);
paymentRoutes.get(
  '/:id/activity',
  requirePermission('payments.read'),
  paymentController.getPaymentById.bind(paymentController)
);

paymentRoutes.post(
  '/:id/allocations',
  requirePermission('payments.allocate'),
  paymentController.allocatePayment.bind(paymentController)
);
paymentRoutes.post(
  '/:id/reverse',
  requirePermission('payments.reverse'),
  paymentController.reversePayment.bind(paymentController)
);
paymentRoutes.post(
  '/:id/refund',
  requirePermission(['payments.refund', 'payments.reverse']),
  paymentController.refundPayment.bind(paymentController)
);
