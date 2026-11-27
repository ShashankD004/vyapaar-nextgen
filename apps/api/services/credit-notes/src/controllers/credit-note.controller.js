import { uuidSchema } from '@vyapaar/shared';
import { creditNoteService } from '../services/credit-note.service.js';
import { creditNoteNumberingService } from '../services/numbering.service.js';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/response.js';
import {
  applyCreditNoteSchema,
  approvalConfigSchema,
  createCreditNoteSchema,
  listCreditNotesQuerySchema,
  numberingConfigSchema,
  rejectCreditNoteSchema,
  updateCreditNoteSchema,
  voidCreditNoteSchema
} from '../validators/credit-note.validator.js';

function assertUuid(id) {
  return uuidSchema.parse(id);
}

export class CreditNoteController {
  async stats(req, res, next) {
    try {
      const data = await creditNoteService.getDashboardStats(req.organizationId);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }

  async exportAll(req, res, next) {
    try {
      const query = listCreditNotesQuerySchema.parse(req.query);
      const items = await creditNoteService.exportCreditNotes(req.organizationId, query);
      return sendSuccess(res, { items, count: items.length });
    } catch (err) {
      return next(err);
    }
  }

  async getApprovalConfig(req, res, next) {
    try {
      const cfg = await creditNoteService.getApprovalConfig(req.organizationId);
      return sendSuccess(res, cfg);
    } catch (err) {
      return next(err);
    }
  }

  async updateApprovalConfig(req, res, next) {
    try {
      const payload = approvalConfigSchema.parse(req.body);
      const cfg = await creditNoteService.updateApprovalConfig(
        req.organizationId,
        payload,
        req.user.id
      );
      return sendSuccess(res, cfg);
    } catch (err) {
      return next(err);
    }
  }

  async getNumberingConfig(req, res, next) {
    try {
      const cfg = await creditNoteNumberingService.getConfig(req.organizationId);
      return sendSuccess(res, cfg);
    } catch (err) {
      return next(err);
    }
  }

  async updateNumberingConfig(req, res, next) {
    try {
      const payload = numberingConfigSchema.parse(req.body);
      const cfg = await creditNoteNumberingService.updateConfig(req.organizationId, payload);
      return sendSuccess(res, cfg);
    } catch (err) {
      return next(err);
    }
  }

  async list(req, res, next) {
    try {
      const query = listCreditNotesQuerySchema.parse(req.query);
      const result = await creditNoteService.listCreditNotes(req.organizationId, query);
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createCreditNoteSchema.parse({
        ...req.body,
        idempotencyKey: req.body?.idempotencyKey || req.headers['idempotency-key'] || null
      });
      const cn = await creditNoteService.createCreditNote(
        req.organizationId,
        payload,
        req.user.id,
        {
          authHeader: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      return sendCreated(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const cn = await creditNoteService.getCreditNoteById(req.organizationId, id);
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async getByNumber(req, res, next) {
    try {
      const cn = await creditNoteService.getCreditNoteByNumber(
        req.organizationId,
        req.params.creditNoteNumber
      );
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async getByInvoice(req, res, next) {
    try {
      const invoiceId = assertUuid(req.params.invoiceId);
      const data = await creditNoteService.getByInvoice(req.organizationId, invoiceId, {
        authHeader: req.headers.authorization,
        correlationId: req.correlationId
      });
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }

  async update(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const payload = updateCreditNoteSchema.parse(req.body);
      const cn = await creditNoteService.updateCreditNote(
        req.organizationId,
        id,
        payload,
        req.user.id,
        {
          authHeader: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async submit(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const cn = await creditNoteService.submitCreditNote(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId
      });
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async approve(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const cn = await creditNoteService.approveCreditNote(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId
      });
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async reject(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const { reason } = rejectCreditNoteSchema.parse(req.body);
      const cn = await creditNoteService.rejectCreditNote(
        req.organizationId,
        id,
        reason,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async issue(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const cn = await creditNoteService.issueCreditNote(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId
      });
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async apply(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const payload = applyCreditNoteSchema.parse({
        ...req.body,
        idempotencyKey: req.body?.idempotencyKey || req.headers['idempotency-key'] || null
      });
      const cn = await creditNoteService.applyCreditNote(
        req.organizationId,
        id,
        payload,
        req.user.id,
        {
          authHeader: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async voidCreditNote(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const { reason } = voidCreditNoteSchema.parse(req.body);
      const cn = await creditNoteService.voidCreditNote(
        req.organizationId,
        id,
        reason,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendSuccess(res, cn);
    } catch (err) {
      return next(err);
    }
  }

  async pdf(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const { buffer, filename } = await creditNoteService.getCreditNotePdf(req.organizationId, id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(buffer);
    } catch (err) {
      return next(err);
    }
  }
}

export const creditNoteController = new CreditNoteController();
