import { Op, fn, col, where as seqWhere } from 'sequelize';
import {
  CreditNote,
  CreditNoteLine,
  CreditNoteTaxSnapshot,
  CreditNoteApplication,
  CreditNoteActivity
} from '../models/index.js';

const SORT_ALLOWLIST = new Set([
  'created_at',
  'issue_date',
  'total_amount',
  'credit_note_number',
  'status'
]);

const FULL_INCLUDES = [
  { model: CreditNoteLine, as: 'lines' },
  { model: CreditNoteTaxSnapshot, as: 'taxSnapshots' },
  { model: CreditNoteApplication, as: 'applications' }
];

export class CreditNoteRepository {
  async findByIdAndOrg(id, organizationId, { includeRelations = false, transaction, lock } = {}) {
    return CreditNote.findOne({
      where: { id, organization_id: organizationId },
      include: includeRelations ? FULL_INCLUDES : undefined,
      order: includeRelations ? [[{ model: CreditNoteLine, as: 'lines' }, 'line_number', 'ASC']] : undefined,
      transaction,
      lock
    });
  }

  async findByNumberAndOrg(creditNoteNumber, organizationId) {
    return CreditNote.findOne({
      where: { credit_note_number: creditNoteNumber, organization_id: organizationId },
      include: FULL_INCLUDES
    });
  }

  async findByIdempotencyKey(idempotencyKey, organizationId, { transaction } = {}) {
    if (!idempotencyKey) return null;
    return CreditNote.findOne({
      where: { idempotency_key: idempotencyKey, organization_id: organizationId },
      include: FULL_INCLUDES,
      transaction
    });
  }

  async findNonVoidedByInvoice(invoiceId, organizationId, { excludeCreditNoteId = null, transaction } = {}) {
    const where = {
      organization_id: organizationId,
      invoice_id: invoiceId,
      status: { [Op.ne]: 'VOIDED' }
    };
    if (excludeCreditNoteId) {
      where.id = { [Op.ne]: excludeCreditNoteId };
    }
    return CreditNote.findAll({
      where,
      include: [{ model: CreditNoteLine, as: 'lines' }],
      transaction
    });
  }

  async list(
    organizationId,
    { q, status, customerId, invoiceId, dateFrom, dateTo, page = 1, limit = 20, sortBy = 'created_at', sortOrder = 'DESC' } = {}
  ) {
    const where = { organization_id: organizationId };
    if (status) where.status = status;
    if (customerId) where.customer_id = customerId;
    if (invoiceId) where.invoice_id = invoiceId;

    if (dateFrom || dateTo) {
      where.issue_date = {};
      if (dateFrom) where.issue_date[Op.gte] = dateFrom;
      if (dateTo) where.issue_date[Op.lte] = dateTo;
    }

    if (q && String(q).trim().length > 0) {
      const term = String(q).trim().toLowerCase();
      where[Op.or] = [
        seqWhere(fn('LOWER', col('CreditNote.credit_note_number')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('CreditNote.draft_reference')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('CreditNote.customer_name')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('CreditNote.invoice_number_snapshot')), { [Op.like]: `%${term}%` })
      ];
    }

    const safeSortBy = SORT_ALLOWLIST.has(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await CreditNote.findAndCountAll({
      where,
      limit: safeLimit,
      offset,
      order: [[safeSortBy, safeSortOrder]]
    });

    return {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / safeLimit))
      }
    };
  }

  async listAllForExport(organizationId, filters = {}) {
    const res = await this.list(organizationId, { ...filters, page: 1, limit: 5000 });
    return res.items;
  }

  async listActivities(creditNoteId, organizationId) {
    return CreditNoteActivity.findAll({
      where: { credit_note_id: creditNoteId, organization_id: organizationId },
      order: [['created_at', 'DESC']],
      limit: 100
    });
  }
}

export const creditNoteRepository = new CreditNoteRepository();
