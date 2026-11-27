import { Router } from 'express';
import { creditNoteController } from '../controllers/credit-note.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAnyPermission, requirePermission } from '../middleware/authorization.js';
import { organizationContext } from '../middleware/organizationContext.js';

export const creditNoteRouter = Router();

creditNoteRouter.use(authenticate, organizationContext);

creditNoteRouter.get('/stats', requirePermission('credit_notes.read'), (req, res, next) =>
  creditNoteController.stats(req, res, next)
);
creditNoteRouter.get(
  '/export',
  requireAnyPermission(['credit_notes.export', 'credit_notes.read']),
  (req, res, next) => creditNoteController.exportAll(req, res, next)
);
creditNoteRouter.get(
  '/approval-config',
  requireAnyPermission(['credit_notes.manage_config', 'credit_notes.read']),
  (req, res, next) => creditNoteController.getApprovalConfig(req, res, next)
);
creditNoteRouter.put(
  '/approval-config',
  requirePermission('credit_notes.manage_config'),
  (req, res, next) => creditNoteController.updateApprovalConfig(req, res, next)
);
creditNoteRouter.get(
  '/numbering-config',
  requireAnyPermission(['credit_notes.manage_config', 'credit_notes.read']),
  (req, res, next) => creditNoteController.getNumberingConfig(req, res, next)
);
creditNoteRouter.put(
  '/numbering-config',
  requirePermission('credit_notes.manage_config'),
  (req, res, next) => creditNoteController.updateNumberingConfig(req, res, next)
);
creditNoteRouter.get(
  '/invoice/:invoiceId',
  requirePermission('credit_notes.read'),
  (req, res, next) => creditNoteController.getByInvoice(req, res, next)
);
creditNoteRouter.get(
  '/number/:creditNoteNumber',
  requirePermission('credit_notes.read'),
  (req, res, next) => creditNoteController.getByNumber(req, res, next)
);

creditNoteRouter.get('/', requirePermission('credit_notes.read'), (req, res, next) =>
  creditNoteController.list(req, res, next)
);
creditNoteRouter.post('/', requirePermission('credit_notes.create'), (req, res, next) =>
  creditNoteController.create(req, res, next)
);
creditNoteRouter.get('/:id', requirePermission('credit_notes.read'), (req, res, next) =>
  creditNoteController.getById(req, res, next)
);
creditNoteRouter.patch('/:id', requirePermission('credit_notes.update'), (req, res, next) =>
  creditNoteController.update(req, res, next)
);
creditNoteRouter.post('/:id/submit', requirePermission('credit_notes.submit'), (req, res, next) =>
  creditNoteController.submit(req, res, next)
);
creditNoteRouter.post('/:id/approve', requirePermission('credit_notes.approve'), (req, res, next) =>
  creditNoteController.approve(req, res, next)
);
creditNoteRouter.post('/:id/reject', requirePermission('credit_notes.approve'), (req, res, next) =>
  creditNoteController.reject(req, res, next)
);
creditNoteRouter.post('/:id/issue', requirePermission('credit_notes.issue'), (req, res, next) =>
  creditNoteController.issue(req, res, next)
);
creditNoteRouter.post('/:id/apply', requirePermission('credit_notes.apply'), (req, res, next) =>
  creditNoteController.apply(req, res, next)
);
creditNoteRouter.post('/:id/void', requirePermission('credit_notes.void'), (req, res, next) =>
  creditNoteController.voidCreditNote(req, res, next)
);
creditNoteRouter.get(
  '/:id/pdf',
  requireAnyPermission(['credit_notes.export', 'credit_notes.read']),
  (req, res, next) => creditNoteController.pdf(req, res, next)
);
