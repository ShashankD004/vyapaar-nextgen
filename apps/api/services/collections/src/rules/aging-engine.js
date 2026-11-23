import { addMoney, formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { AGING_BUCKETS, DEFAULT_CURRENCY } from '../constants/collections.constants.js';

export class AgingEngine {
  /**
   * Determine the aging bucket for an invoice based on due date and calculation date
   */
  static getAgingBucket(dueDateStr, asOfDate = new Date()) {
    const dueDate = new Date(dueDateStr);
    const asOf = new Date(asOfDate);
    
    // Normalize to date boundaries (midnight UTC)
    const dueTime = Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
    const asOfTime = Date.UTC(asOf.getFullYear(), asOf.getMonth(), asOf.getDate());

    const diffMs = asOfTime - dueTime;
    const daysOverdue = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (daysOverdue <= 0) {
      return { bucket: AGING_BUCKETS.NOT_YET_DUE, daysOverdue: 0 };
    }
    if (daysOverdue <= 30) {
      return { bucket: AGING_BUCKETS.DAYS_1_30, daysOverdue };
    }
    if (daysOverdue <= 60) {
      return { bucket: AGING_BUCKETS.DAYS_31_60, daysOverdue };
    }
    if (daysOverdue <= 90) {
      return { bucket: AGING_BUCKETS.DAYS_61_90, daysOverdue };
    }
    if (daysOverdue <= 120) {
      return { bucket: AGING_BUCKETS.DAYS_91_120, daysOverdue };
    }
    return { bucket: AGING_BUCKETS.OVER_120, daysOverdue };
  }

  /**
   * Calculate aging analysis across a portfolio of authoritative invoices
   * Invoices must be eligible: status in ['issued', 'partially_paid'] and balance_due > 0
   */
  static analyzeReceivables(invoices = [], asOfDate = new Date()) {
    const asOfISO = (asOfDate instanceof Date ? asOfDate : new Date(asOfDate)).toISOString();
    
    // Currency-segregated buckets and totals
    const byCurrency = {};

    const eligibleInvoices = invoices.filter((inv) => {
      const balance = parseFloat(inv.balance_due || '0');
      const status = inv.status || 'draft';
      return ['issued', 'partially_paid'].includes(status) && balance > 0;
    });

    for (const inv of eligibleInvoices) {
      const cur = inv.currency || DEFAULT_CURRENCY;
      const precision = getCurrencyPrecision(cur);

      if (!byCurrency[cur]) {
        byCurrency[cur] = {
          currency: cur,
          asOfDate: asOfISO,
          totalOutstanding: formatMoney(0, precision),
          totalOverdue: formatMoney(0, precision),
          eligibleInvoiceCount: 0,
          overdueInvoiceCount: 0,
          buckets: {
            [AGING_BUCKETS.NOT_YET_DUE]: { totalAmount: formatMoney(0, precision), count: 0 },
            [AGING_BUCKETS.DAYS_1_30]: { totalAmount: formatMoney(0, precision), count: 0 },
            [AGING_BUCKETS.DAYS_31_60]: { totalAmount: formatMoney(0, precision), count: 0 },
            [AGING_BUCKETS.DAYS_61_90]: { totalAmount: formatMoney(0, precision), count: 0 },
            [AGING_BUCKETS.DAYS_91_120]: { totalAmount: formatMoney(0, precision), count: 0 },
            [AGING_BUCKETS.OVER_120]: { totalAmount: formatMoney(0, precision), count: 0 }
          },
          items: []
        };
      }

      const balance = formatMoney(inv.balance_due, precision);
      const { bucket, daysOverdue } = this.getAgingBucket(inv.due_date, asOfDate);

      const target = byCurrency[cur];
      target.eligibleInvoiceCount += 1;
      target.totalOutstanding = addMoney(target.totalOutstanding, balance, precision);

      if (daysOverdue > 0) {
        target.overdueInvoiceCount += 1;
        target.totalOverdue = addMoney(target.totalOverdue, balance, precision);
      }

      target.buckets[bucket].count += 1;
      target.buckets[bucket].totalAmount = addMoney(
        target.buckets[bucket].totalAmount,
        balance,
        precision
      );

      target.items.push({
        invoiceId: inv.id,
        invoiceNumber: inv.invoice_number,
        customerId: inv.customer_id,
        customerName: inv.customer_name || 'Unknown Customer',
        issueDate: inv.issue_date,
        dueDate: inv.due_date,
        originalAmount: formatMoney(inv.grand_total, precision),
        balanceDue: balance,
        currency: cur,
        daysOverdue,
        agingBucket: bucket
      });
    }

    return {
      asOfDate: asOfISO,
      totalCurrencies: Object.keys(byCurrency).length,
      reports: byCurrency
    };
  }
}
