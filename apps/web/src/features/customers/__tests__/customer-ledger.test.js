import { describe, it, expect } from 'vitest';
import { buildCustomerLedger, toPaise, formatPaiseINR } from '../customerLedger.js';

describe('Customer Ledger Financial Correctness (BigInt Paise)', () => {
  const orgId = 'shop-a';
  const custId = 'cust-1';

  it('excludes draft, voided, and cancelled invoices and keeps eligible invoices', () => {
    const ledger = buildCustomerLedger({
      customerId: custId,
      organizationId: orgId,
      invoices: [
        { id: 'i1', organization_id: orgId, customer_id: custId, status: 'draft', grand_total: '500.00', issue_date: '2026-12-01' },
        { id: 'i2', organization_id: orgId, customer_id: custId, status: 'voided', grand_total: '300.00', issue_date: '2026-12-01' },
        { id: 'i3', organization_id: orgId, customer_id: custId, status: 'cancelled', grand_total: '200.00', issue_date: '2026-12-01' },
        { id: 'i4', organization_id: orgId, customer_id: custId, status: 'sent', grand_total: '1000.10', issue_date: '2026-12-02' },
        { id: 'i5', organization_id: orgId, customer_id: custId, status: 'partially_paid', grand_total: '200.20', issue_date: '2026-12-03' }
      ]
    });

    expect(ledger.entries).toHaveLength(2);
    expect(ledger.totalBilledPaise).toBe(120030n);
    expect(formatPaiseINR(ledger.totalBilledPaise)).toBe('₹1,200.30');
  });

  it('prevents duplicate counting, filters cross-shop/cross-customer records, and distinguishes allocated vs unallocated payments', () => {
    const ledger = buildCustomerLedger({
      customerId: custId,
      organizationId: orgId,
      invoices: [
        { id: 'i1', organization_id: orgId, customer_id: custId, status: 'sent', grand_total: '1500.00', issue_date: '2026-12-01' },
        { id: 'i1', organization_id: orgId, customer_id: custId, status: 'sent', grand_total: '1500.00', issue_date: '2026-12-01' },
        { id: 'i-other-cust', organization_id: orgId, customer_id: 'cust-2', status: 'sent', grand_total: '9999.00', issue_date: '2026-12-01' },
        { id: 'i-other-org', organization_id: 'shop-b', customer_id: custId, status: 'sent', grand_total: '8888.00', issue_date: '2026-12-01' }
      ],
      payments: [
        {
          id: 'p1',
          organization_id: orgId,
          customer_id: custId,
          status: 'completed',
          amount: '700.00',
          allocated_amount: '500.00',
          unallocated_amount: '200.00',
          payment_date: '2026-12-02',
          payment_method: 'upi'
        },
        {
          id: 'p1',
          organization_id: orgId,
          customer_id: custId,
          status: 'completed',
          amount: '700.00',
          allocated_amount: '500.00',
          unallocated_amount: '200.00',
          payment_date: '2026-12-02',
          payment_method: 'upi'
        }
      ],
      creditNotes: [
        { id: 'cn1', organization_id: orgId, customer_id: custId, status: 'issued', total_amount: '100.50', issue_date: '2026-12-03' },
        { id: 'cn-draft', organization_id: orgId, customer_id: custId, status: 'draft', total_amount: '500.00', issue_date: '2026-12-03' }
      ]
    });

    expect(ledger.entries).toHaveLength(3);
    expect(ledger.entries[0].balancePaise).toBe(150000n);
    expect(ledger.entries[1].balancePaise).toBe(80000n);
    expect(ledger.entries[1].description).toContain('₹500.00 allocated, ₹200.00 unallocated');
    expect(ledger.entries[2].balancePaise).toBe(69950n);
    expect(ledger.totalAllocatedPaise).toBe(50000n);
    expect(ledger.totalUnallocatedPaise).toBe(20000n);
    expect(ledger.balancePaise).toBe(69950n);
    expect(toPaise('0.10') + toPaise('0.20')).toBe(30n);
  });
});
