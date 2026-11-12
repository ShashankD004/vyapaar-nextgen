import { Router } from 'express';
import { invoiceController } from '../controllers/invoice.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAnyPermission, requirePermission } from '../middleware/authorization.js';
import { organizationContext } from '../middleware/organizationContext.js';

export const invoiceRouter = Router();

invoiceRouter.use(authenticate, organizationContext);

invoiceRouter.get('/stats', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.stats(req, res, next)
);
invoiceRouter.get('/summary', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.stats(req, res, next)
);
invoiceRouter.get('/search', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.list(req, res, next)
);
invoiceRouter.get(
  '/numbering-config',
  requireAnyPermission(['invoices.manage_numbering', 'invoices.read']),
  (req, res, next) => invoiceController.getNumberingConfig(req, res, next)
);
invoiceRouter.put(
  '/numbering-config',
  requirePermission('invoices.manage_numbering'),
  (req, res, next) => invoiceController.updateNumberingConfig(req, res, next)
);

invoiceRouter.get('/', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.list(req, res, next)
);
invoiceRouter.post('/', requirePermission('invoices.create'), (req, res, next) =>
  invoiceController.create(req, res, next)
);
invoiceRouter.get('/:id', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.getById(req, res, next)
);
invoiceRouter.get('/:id/preview', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.preview(req, res, next)
);
invoiceRouter.patch(
  '/:id',
  requireAnyPermission(['invoices.update_draft', 'invoices.update']),
  (req, res, next) => invoiceController.update(req, res, next)
);
invoiceRouter.put(
  '/:id',
  requireAnyPermission(['invoices.update_draft', 'invoices.update']),
  (req, res, next) => invoiceController.update(req, res, next)
);
invoiceRouter.delete(
  '/:id',
  requirePermission('invoices.delete_draft'),
  (req, res, next) => invoiceController.deleteDraft(req, res, next)
);
invoiceRouter.post('/:id/issue', requirePermission('invoices.issue'), (req, res, next) =>
  invoiceController.issue(req, res, next)
);
invoiceRouter.post('/:id/void', requirePermission('invoices.void'), (req, res, next) =>
  invoiceController.voidInvoice(req, res, next)
);
invoiceRouter.post('/:id/revise', requirePermission('invoices.create'), (req, res, next) =>
  invoiceController.revise(req, res, next)
);
invoiceRouter.get(
  '/:id/pdf',
  requireAnyPermission(['invoices.export', 'invoices.read']),
  (req, res, next) => invoiceController.pdf(req, res, next)
);
invoiceRouter.get('/:id/history', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.history(req, res, next)
);
invoiceRouter.get('/:id/activity', requirePermission('invoices.read'), (req, res, next) =>
  invoiceController.activity(req, res, next)
);
