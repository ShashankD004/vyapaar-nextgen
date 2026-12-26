import { Op, QueryTypes, fn, col, where as seqWhere } from 'sequelize';
import { sequelize } from '../config/database.js';
import { addDecimal, compareDecimal, formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { Invoice } from '../models/Invoice.js';
import { InvoiceLine } from '../models/InvoiceLine.js';
import { InvoiceStatusHistory } from '../models/InvoiceStatusHistory.js';
import { InvoiceTaxSnapshot } from '../models/InvoiceTaxSnapshot.js';
import { InvoiceActivity } from '../models/InvoiceActivity.js';

const SORT_ALLOWLIST = new Set([
  'issue_date',
  'due_date',
  'grand_total',
  'balance_due',
  'invoice_number',
  'created_at',
  'updated_at'
]);

const DETAIL_INCLUDES = [
  { model: InvoiceLine, as: 'lines' },
  { model: InvoiceTaxSnapshot, as: 'taxSnapshots' },
  { model: InvoiceStatusHistory, as: 'statusHistory' }
];

export class InvoiceRepository {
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

  async attachCanonicalCustomerNames(organizationId, invoices) {
    const list = Array.isArray(invoices) ? invoices : invoices ? [invoices] : [];
    if (list.length === 0) return invoices;

    const customerNamesMap = await this.resolveCustomerNamesMap(
      organizationId,
      list.map((inv) => inv.customer_id)
    );

    for (const inv of list) {
      const canonical = customerNamesMap.get(inv.customer_id);
      if (canonical) {
        if (typeof inv.setDataValue === 'function') {
          inv.setDataValue('customer_name', canonical);
        }
        inv.customer_name = canonical;
      }
    }

    return invoices;
  }

  async findByIdAndOrg(id, organizationId, options = {}) {
    const invoice = await Invoice.findOne({
      where: { id, organization_id: organizationId },
      include: options.includeDetails ? DETAIL_INCLUDES : [{ model: InvoiceLine, as: 'lines' }],
      order: options.includeDetails
        ? [
            [{ model: InvoiceLine, as: 'lines' }, 'line_number', 'ASC'],
            [{ model: InvoiceStatusHistory, as: 'statusHistory' }, 'changed_at', 'DESC']
          ]
        : [[{ model: InvoiceLine, as: 'lines' }, 'line_number', 'ASC']],
      ...options
    });
    if (invoice && !options.transaction) {
      await this.attachCanonicalCustomerNames(organizationId, invoice);
    }
    return invoice;
  }

  async list(
    organizationId,
    {
      q,
      status,
      customerId,
      currency,
      dateFrom,
      dateTo,
      overdueOnly = false,
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = {}
  ) {
    const where = { organization_id: organizationId };

    if (status) {
      where.status = status;
    }
    if (customerId) {
      where.customer_id = customerId;
    }
    if (currency) {
      where.currency = String(currency).trim().toUpperCase();
    }
    if (dateFrom || dateTo) {
      where.issue_date = {};
      if (dateFrom) where.issue_date[Op.gte] = dateFrom;
      if (dateTo) where.issue_date[Op.lte] = dateTo;
    }
    if (overdueOnly) {
      const today = new Date().toISOString().slice(0, 10);
      where.status = { [Op.in]: ['issued', 'partially_paid'] };
      where.due_date = { [Op.lt]: today };
    }
    if (q && String(q).trim()) {
      const term = String(q).trim().toLowerCase();
      const matchingCustomerIds = await this.searchCustomerIdsByQuery(organizationId, term);
      where[Op.or] = [
        seqWhere(fn('LOWER', col('Invoice.invoice_number')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Invoice.draft_reference')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Invoice.customer_name')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Invoice.po_number')), { [Op.like]: `%${term}%` }),
        ...(matchingCustomerIds.length > 0 ? [{ customer_id: { [Op.in]: matchingCustomerIds } }] : [])
      ];
    }

    const safeSortBy = SORT_ALLOWLIST.has(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await Invoice.findAndCountAll({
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

  async getStats(organizationId) {
    const all = await Invoice.findAll({
      where: { organization_id: organizationId },
      attributes: ['status', 'currency', 'grand_total', 'balance_due', 'paid_amount', 'due_date']
    });

    const today = new Date().toISOString().slice(0, 10);
    let draftCount = 0;
    let issuedCount = 0;
    let partiallyPaidCount = 0;
    let paidCount = 0;
    let voidedCount = 0;
    let overdueCount = 0;

    let totalBilled = '0.00';
    let totalOutstanding = '0.00';
    let totalOverdue = '0.00';
    const byCurrencyMap = new Map();

    for (const inv of all) {
      if (inv.status === 'draft') {
        draftCount += 1;
        continue;
      }
      if (inv.status === 'voided') {
        voidedCount += 1;
        continue;
      }

      if (inv.status === 'issued') issuedCount += 1;
      else if (inv.status === 'partially_paid') partiallyPaidCount += 1;
      else if (inv.status === 'paid') paidCount += 1;

      const cur = inv.currency || 'INR';
      const prec = getCurrencyPrecision(cur);
      const bucket = byCurrencyMap.get(cur) || {
        currency: cur,
        count: 0,
        totalBilled: formatMoney('0', prec),
        totalOutstanding: formatMoney('0', prec),
        totalOverdue: formatMoney('0', prec)
      };
      bucket.count += 1;
      bucket.totalBilled = formatMoney(addDecimal(bucket.totalBilled, inv.grand_total), prec);
      bucket.totalOutstanding = formatMoney(addDecimal(bucket.totalOutstanding, inv.balance_due), prec);

      totalBilled = addDecimal(totalBilled, inv.grand_total);
      totalOutstanding = addDecimal(totalOutstanding, inv.balance_due);

      if (
        (inv.status === 'issued' || inv.status === 'partially_paid') &&
        compareDecimal(inv.balance_due, '0') > 0 &&
        inv.due_date < today
      ) {
        overdueCount += 1;
        totalOverdue = addDecimal(totalOverdue, inv.balance_due);
        bucket.totalOverdue = formatMoney(addDecimal(bucket.totalOverdue, inv.balance_due), prec);
      }

      byCurrencyMap.set(cur, bucket);
    }

    return {
      totalInvoices: all.length,
      draftCount,
      issuedCount,
      partiallyPaidCount,
      paidCount,
      voidedCount,
      overdueCount,
      totalBilled: formatMoney(totalBilled),
      totalOutstanding: formatMoney(totalOutstanding),
      totalOverdue: formatMoney(totalOverdue),
      byCurrency: Array.from(byCurrencyMap.values()),
      note: 'Invoiced and outstanding amounts represent billing obligations, not collected cash receipts (pending Module 8 Payments Service integration).'
    };
  }

  async listActivity(invoiceId, organizationId, { page = 1, limit = 30 } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await InvoiceActivity.findAndCountAll({
      where: { invoice_id: invoiceId, organization_id: organizationId },
      order: [['created_at', 'DESC']],
      limit: safeLimit,
      offset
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
}

export const invoiceRepository = new InvoiceRepository();
