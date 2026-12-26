import { Op, QueryTypes, fn, col, where as seqWhere } from 'sequelize';
import { sequelize } from '../config/database.js';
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
  async resolveCustomerNamesMap(organizationId, customerIds = []) {
    const uniqueIds = [...new Set(customerIds.filter(Boolean))];
    if (!organizationId || uniqueIds.length === 0) {
      return new Map();
    }
    try {
      const rows = await sequelize.query(
        'SELECT id, customer_name, display_name FROM customers WHERE organization_id = :organizationId AND id IN (:customerIds)',
        {
          replacements: { organizationId, customerIds: uniqueIds },
          type: QueryTypes.SELECT
        }
      );
      const map = new Map();
      for (const row of rows) {
        const canonical = row.customer_name || row.display_name;
        if (canonical) {
          map.set(row.id, canonical);
        }
      }
      return map;
    } catch {
      // Unit tests run against SQLite without the customers table
      return new Map();
    }
  }

  async searchCustomerIdsByQuery(organizationId, term) {
    if (!organizationId || !term) {
      return [];
    }
    try {
      const rows = await sequelize.query(
        'SELECT id FROM customers WHERE organization_id = :organizationId AND (LOWER(customer_name) LIKE :term OR LOWER(display_name) LIKE :term OR LOWER(phone) LIKE :term OR LOWER(email) LIKE :term OR LOWER(customer_code) LIKE :term)',
        {
          replacements: { organizationId, term: `%${term}%` },
          type: QueryTypes.SELECT
        }
      );
      return rows.map((r) => r.id).filter(Boolean);
    } catch {
      return [];
    }
  }

  async attachCanonicalCustomerNames(organizationId, creditNotes) {
    const list = Array.isArray(creditNotes) ? creditNotes : creditNotes ? [creditNotes] : [];
    if (list.length === 0) return creditNotes;

    const customerNamesMap = await this.resolveCustomerNamesMap(
      organizationId,
      list.map((cn) => cn.customer_id)
    );

    for (const cn of list) {
      const canonical = customerNamesMap.get(cn.customer_id);
      if (canonical) {
        if (typeof cn.setDataValue === 'function') {
          cn.setDataValue('customer_name', canonical);
        }
        cn.customer_name = canonical;
      }
    }

    return creditNotes;
  }

  async findByIdAndOrg(id, organizationId, { includeRelations = false, transaction, lock } = {}) {
    const cn = await CreditNote.findOne({
      where: { id, organization_id: organizationId },
      include: includeRelations ? FULL_INCLUDES : undefined,
      order: includeRelations ? [[{ model: CreditNoteLine, as: 'lines' }, 'line_number', 'ASC']] : undefined,
      transaction,
      lock
    });
    if (cn && !transaction) {
      await this.attachCanonicalCustomerNames(organizationId, cn);
    }
    return cn;
  }

  async findByNumberAndOrg(creditNoteNumber, organizationId) {
    const cn = await CreditNote.findOne({
      where: { credit_note_number: creditNoteNumber, organization_id: organizationId },
      include: FULL_INCLUDES
    });
    if (cn) {
      await this.attachCanonicalCustomerNames(organizationId, cn);
    }
    return cn;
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
      const matchingCustomerIds = await this.searchCustomerIdsByQuery(organizationId, term);
      where[Op.or] = [
        seqWhere(fn('LOWER', col('CreditNote.credit_note_number')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('CreditNote.draft_reference')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('CreditNote.customer_name')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('CreditNote.invoice_number_snapshot')), { [Op.like]: `%${term}%` }),
        ...(matchingCustomerIds.length > 0 ? [{ customer_id: { [Op.in]: matchingCustomerIds } }] : [])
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

    await this.attachCanonicalCustomerNames(organizationId, rows);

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
