import { uuidSchema } from '@vyapaar/shared';
import { invoiceService } from '../services/invoice.service.js';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/response.js';
import {
  createInvoiceDraftSchema,
  listInvoicesQuerySchema,
  numberingConfigSchema,
  updateInvoiceDraftSchema,
  voidInvoiceSchema
} from '../validators/invoice.validator.js';

export class InvoiceController {
  async list(req, res, next) {
    try {
      const query = listInvoicesQuerySchema.parse(req.query);
      const result = await invoiceService.listInvoices(req.organizationId, query);
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async stats(req, res, next) {
    try {
      const stats = await invoiceService.getStats(req.organizationId);
      return sendSuccess(res, stats);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createInvoiceDraftSchema.parse(req.body);
      const invoice = await invoiceService.createDraft(
        req.organizationId,
        payload,
        req.user.id,
        {
          authorization: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      return sendCreated(res, invoice);
    } catch (err) {
      return next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const invoice = await invoiceService.getInvoiceById(req.organizationId, id);
      return sendSuccess(res, invoice);
    } catch (err) {
      return next(err);
    }
  }

  async update(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const payload = updateInvoiceDraftSchema.parse(req.body);
      const invoice = await invoiceService.updateDraft(
        req.organizationId,
        id,
        payload,
        req.user.id,
        {
          authorization: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      return sendSuccess(res, invoice);
    } catch (err) {
      return next(err);
    }
  }

  async issue(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const invoice = await invoiceService.issueInvoice(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId
      });
      return sendSuccess(res, invoice);
    } catch (err) {
      return next(err);
    }
  }

  async voidInvoice(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const { reason } = voidInvoiceSchema.parse(req.body);
      const invoice = await invoiceService.voidInvoice(
        req.organizationId,
        id,
        reason,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendSuccess(res, invoice);
    } catch (err) {
      return next(err);
    }
  }

  async revise(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const invoice = await invoiceService.reviseInvoice(req.organizationId, id, req.user.id, {
        authorization: req.headers.authorization,
        correlationId: req.correlationId
      });
      return sendCreated(res, invoice);
    } catch (err) {
      return next(err);
    }
  }

  async pdf(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const { buffer, filename } = await invoiceService.generatePdf(req.organizationId, id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      return res.status(200).send(buffer);
    } catch (err) {
      return next(err);
    }
  }

  async activity(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const result = await invoiceService.getActivity(req.organizationId, id, req.query);
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async history(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const result = await invoiceService.getHistory(req.organizationId, id, req.query);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async preview(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const preview = await invoiceService.previewInvoice(req.organizationId, id);
      return sendSuccess(res, preview);
    } catch (err) {
      return next(err);
    }
  }

  async deleteDraft(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const result = await invoiceService.deleteDraft(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId
      });
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async getNumberingConfig(req, res, next) {
    try {
      const config = await invoiceService.getNumberingConfig(req.organizationId);
      return sendSuccess(res, config);
    } catch (err) {
      return next(err);
    }
  }

  async updateNumberingConfig(req, res, next) {
    try {
      const payload = numberingConfigSchema.parse(req.body);
      const config = await invoiceService.updateNumberingConfig(req.organizationId, payload);
      return sendSuccess(res, config);
    } catch (err) {
      return next(err);
    }
  }
}

export const invoiceController = new InvoiceController();
