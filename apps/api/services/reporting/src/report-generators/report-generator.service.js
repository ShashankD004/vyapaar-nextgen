import { addDecimal, compareDecimal, roundHalfUp } from '@vyapaar/shared';
import { sourceAdapter } from '../services/source-adapter.service.js';

function diffDays(dueDateStr, asOfStr) {
  const due = new Date(`${dueDateStr}T00:00:00Z`);
  const asOf = new Date(`${asOfStr}T00:00:00Z`);
  return Math.floor((asOf - due) / (1000 * 60 * 60 * 24));
}

function getDateInTimezone(date, timezone = 'Asia/Kolkata') {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  } catch (_e) {
    return date.toISOString().slice(0, 10);
  }
}

export class ReportGeneratorService {
  async generate(reportCode, organizationId, { filters = {}, timezone = 'Asia/Kolkata', authHeader, correlationId } = {}) {
    const asOfDate = filters.asOfDate || getDateInTimezone(new Date(), timezone);
    const sourceDataAsOf = new Date().toISOString();

    if (reportCode === 'ar_summary' || reportCode === 'ar_ageing' || reportCode === 'outstanding_invoices' || reportCode === 'invoice_register') {
      let invoices = await sourceAdapter.fetchRecords('invoices', organizationId, { authHeader, correlationId, filters });
      if (filters.currency) {
        invoices = invoices.filter((i) => String(i.currency).toUpperCase() === filters.currency.toUpperCase());
      }
      if (filters.customerId) {
        invoices = invoices.filter((i) => i.customer_id === filters.customerId);
      }
      if (filters.dateFrom) {
        invoices = invoices.filter((i) => String(i.issue_date) >= filters.dateFrom);
      }
      if (filters.dateTo) {
        invoices = invoices.filter((i) => String(i.issue_date) <= filters.dateTo);
      }

      if (reportCode === 'ar_summary') {
        const byCurrency = new Map();
        for (const inv of invoices) {
          if (['draft', 'voided'].includes(String(inv.status).toLowerCase())) continue;
          const cur = inv.currency || 'INR';
          const b = byCurrency.get(cur) || {
            currency: cur,
            invoice_count: 0,
            grand_total: '0',
            paid_amount: '0',
            credited_amount: '0',
            outstanding_amount: '0'
          };
          b.invoice_count += 1;
          b.grand_total = addDecimal(b.grand_total, String(inv.grand_total || '0'));
          b.paid_amount = addDecimal(b.paid_amount, String(inv.paid_amount || '0'));
          b.credited_amount = addDecimal(b.credited_amount, String(inv.credited_amount || '0'));
          b.outstanding_amount = addDecimal(b.outstanding_amount, String(inv.balance_due ?? inv.grand_total ?? '0'));
          byCurrency.set(cur, b);
        }
        const rows = Array.from(byCurrency.values()).map((r) => ({
          ...r,
          grand_total: roundHalfUp(r.grand_total, 2),
          paid_amount: roundHalfUp(r.paid_amount, 2),
          credited_amount: roundHalfUp(r.credited_amount, 2),
          outstanding_amount: roundHalfUp(r.outstanding_amount, 2)
        }));
        return { rows, summaryMetrics: { currencies: rows.length, asOfDate }, sourceDataAsOf };
      }

      if (reportCode === 'ar_ageing') {
        const bucketsByCur = new Map();
        for (const inv of invoices) {
          if (['draft', 'voided', 'paid'].includes(String(inv.status).toLowerCase())) continue;
          const bal = String(inv.balance_due ?? '0');
          if (compareDecimal(bal, '0') <= 0) continue;
          const cur = inv.currency || 'INR';
          const b = bucketsByCur.get(cur) || {
            currency: cur,
            not_due: '0',
            bucket_1_30: '0',
            bucket_31_60: '0',
            bucket_61_90: '0',
            bucket_91_120: '0',
            bucket_over_120: '0',
            total_outstanding: '0'
          };
          const overdueDays = inv.due_date ? diffDays(inv.due_date, asOfDate) : 0;
          if (overdueDays <= 0) b.not_due = addDecimal(b.not_due, bal);
          else if (overdueDays <= 30) b.bucket_1_30 = addDecimal(b.bucket_1_30, bal);
          else if (overdueDays <= 60) b.bucket_31_60 = addDecimal(b.bucket_31_60, bal);
          else if (overdueDays <= 90) b.bucket_61_90 = addDecimal(b.bucket_61_90, bal);
          else if (overdueDays <= 120) b.bucket_91_120 = addDecimal(b.bucket_91_120, bal);
          else b.bucket_over_120 = addDecimal(b.bucket_over_120, bal);
          b.total_outstanding = addDecimal(b.total_outstanding, bal);
          bucketsByCur.set(cur, b);
        }
        const rows = Array.from(bucketsByCur.values()).map((r) => ({
          currency: r.currency,
          not_due: roundHalfUp(r.not_due, 2),
          bucket_1_30: roundHalfUp(r.bucket_1_30, 2),
          bucket_31_60: roundHalfUp(r.bucket_31_60, 2),
          bucket_61_90: roundHalfUp(r.bucket_61_90, 2),
          bucket_91_120: roundHalfUp(r.bucket_91_120, 2),
          bucket_over_120: roundHalfUp(r.bucket_over_120, 2),
          total_outstanding: roundHalfUp(r.total_outstanding, 2)
        }));
        return { rows, summaryMetrics: { asOfDate, timezone, currencies: rows.length }, sourceDataAsOf };
      }

      if (reportCode === 'outstanding_invoices') {
        const rows = invoices
          .filter((inv) => !['draft', 'voided', 'paid'].includes(String(inv.status).toLowerCase()))
          .map((inv) => ({
            ...inv,
            days_overdue: Math.max(0, inv.due_date ? diffDays(inv.due_date, asOfDate) : 0)
          }));
        return { rows, summaryMetrics: { count: rows.length, asOfDate }, sourceDataAsOf };
      }

      return { rows: invoices, summaryMetrics: { count: invoices.length }, sourceDataAsOf };
    }

    if (reportCode === 'payments_received' || reportCode === 'unallocated_payments') {
      let payments = await sourceAdapter.fetchRecords('payments', organizationId, { authHeader, correlationId, filters });
      if (filters.currency) payments = payments.filter((p) => p.currency === filters.currency);
      if (reportCode === 'unallocated_payments') {
        payments = payments.filter((p) => compareDecimal(String(p.unallocated_amount || '0'), '0') > 0);
      }
      payments = payments.map((p) => ({
        ...p,
        customer_name: p.customer_name || p.customer_name_snapshot || 'Customer'
      }));
      return { rows: payments, summaryMetrics: { count: payments.length }, sourceDataAsOf };
    }

    if (reportCode === 'credit_notes_register') {
      let notes = await sourceAdapter.fetchRecords('credit-notes', organizationId, { authHeader, correlationId, filters });
      if (filters.currency) notes = notes.filter((c) => c.currency === filters.currency);
      if (filters.status) notes = notes.filter((c) => c.status === filters.status);
      return { rows: notes, summaryMetrics: { count: notes.length }, sourceDataAsOf };
    }

    if (reportCode === 'collections_performance' || reportCode === 'broken_promises') {
      const cases = await sourceAdapter.fetchRecords('collections', organizationId, { authHeader, correlationId, filters });
      const rows = reportCode === 'broken_promises'
        ? cases.filter((c) => String(c.promise_status).toLowerCase() === 'broken')
        : cases;
      return { rows, summaryMetrics: { count: rows.length }, sourceDataAsOf };
    }

    if (reportCode === 'reconciliation_summary') {
      const sessions = await sourceAdapter.fetchRecords('reconciliation', organizationId, { authHeader, correlationId, filters });
      return { rows: sessions, summaryMetrics: { count: sessions.length }, sourceDataAsOf };
    }

    if (reportCode === 'customer_outstanding') {
      const [customers, invoices, risks] = await Promise.all([
        sourceAdapter.fetchRecords('customers', organizationId, { authHeader, correlationId, filters }),
        sourceAdapter.fetchRecords('invoices', organizationId, { authHeader, correlationId, filters }),
        sourceAdapter.fetchRecords('intelligence', organizationId, { authHeader, correlationId, filters })
      ]);
      const riskByCustomer = new Map(risks.map((r) => [r.customer_id, r.risk_band]));
      const rows = customers.map((cust) => {
        const custInvoices = invoices.filter((i) => i.customer_id === cust.id && !['draft', 'voided'].includes(String(i.status).toLowerCase()));
        let invoiced = '0';
        let outstanding = '0';
        for (const inv of custInvoices) {
          invoiced = addDecimal(invoiced, String(inv.grand_total || '0'));
          outstanding = addDecimal(outstanding, String(inv.balance_due ?? '0'));
        }
        return {
          customer_code: cust.customer_code,
          customer_name: cust.customer_name || cust.display_name || cust.name || cust.legal_name || 'Customer',
          city: cust.city || '',
          state: cust.state || '',
          currency: custInvoices[0]?.currency || 'INR',
          total_invoiced: roundHalfUp(invoiced, 2),
          total_outstanding: roundHalfUp(outstanding, 2),
          risk_band: riskByCustomer.get(cust.id) || 'unassessed'
        };
      });
      return { rows, summaryMetrics: { customerCount: rows.length }, sourceDataAsOf };
    }

    if (reportCode === 'product_catalogue_tax') {
      const products = await sourceAdapter.fetchRecords('products', organizationId, { authHeader, correlationId, filters });
      return { rows: products, summaryMetrics: { count: products.length }, sourceDataAsOf };
    }

    if (reportCode === 'workflow_execution_summary') {
      const instances = await sourceAdapter.fetchRecords('workflow', organizationId, { authHeader, correlationId, filters });
      return { rows: instances, summaryMetrics: { count: instances.length }, sourceDataAsOf };
    }

    if (reportCode === 'audit_activity_summary') {
      const events = await sourceAdapter.fetchRecords('audit', organizationId, { authHeader, correlationId, filters });
      return { rows: events, summaryMetrics: { count: events.length }, sourceDataAsOf };
    }

    return { rows: [], summaryMetrics: {}, sourceDataAsOf };
  }
}

export const reportGenerator = new ReportGeneratorService();
