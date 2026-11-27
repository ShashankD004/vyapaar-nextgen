import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { CreditNoteDashboard } from '../CreditNoteDashboard.jsx';
import { CreditNoteList } from '../CreditNoteList.jsx';
import { CreditNoteDetail } from '../CreditNoteDetail.jsx';
import * as api from '../../../services/api.js';

const SAMPLE_STATS = {
  totalCreditNotes: 14,
  draftCount: 2,
  pendingApprovalCount: 3,
  approvedCount: 1,
  issuedCount: 4,
  partiallyAppliedCount: 2,
  fullyAppliedCount: 2,
  voidedCount: 0,
  totalIssuedCreditAmount: '145000.00',
  totalAppliedCreditAmount: '95000.00',
  totalUnappliedCreditAmount: '50000.00'
};

const SAMPLE_CREDIT_NOTES = [
  {
    id: 'cn-001',
    credit_note_number: 'CN-FY2627-000001',
    draft_reference: 'CN-DRF-AAA11111',
    customer_name: 'Namma Industrial Supplies Pvt Ltd',
    customer_gstin: '29AABCN1234F1Z5',
    invoice_number_snapshot: 'INV-2627-000101',
    invoice_date_snapshot: '2026-11-10',
    issue_date: '2026-11-20',
    reason_code: 'goods_returned',
    currency: 'INR',
    total_amount: '2360.00',
    applied_amount: '2360.00',
    remaining_credit_amount: '0.00',
    status: 'FULLY_APPLIED',
    lines: [
      {
        id: 'line-1',
        line_number: 1,
        sku_snapshot: 'CAUV-SEN-01',
        product_name_snapshot: 'Cauvery Precision Sensor S1',
        hsn_sac_snapshot: '85176290',
        quantity: '2.0000',
        unit_price: '1000.0000',
        taxable_amount: '2000.00',
        tax_amount: '360.00',
        tax_rate_snapshot: '18.00',
        line_total: '2360.00'
      }
    ],
    taxSnapshots: [
      { id: 't1', tax_component: 'CGST', tax_rate: '9.00', taxable_amount: '2000.00', tax_amount: '180.00' },
      { id: 't2', tax_component: 'SGST', tax_rate: '9.00', taxable_amount: '2000.00', tax_amount: '180.00' }
    ],
    activities: [
      { id: 'act-1', title: 'Credit note issued: CN-FY2627-000001', description: 'Issued by Kavya Hegde' }
    ]
  }
];

describe('Module 17 Credit Notes Web UI Components', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('1. CreditNoteDashboard renders backend KPI cards and exact credit amounts', () => {
    render(<CreditNoteDashboard stats={SAMPLE_STATS} />);
    expect(screen.getByText('Total Credit Notes')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText('INR 145000.00')).toBeInTheDocument();
    expect(screen.getByText('INR 50000.00')).toBeInTheDocument();
  });

  it('2. CreditNoteList renders Karnataka customer credit note row and triggers view callback', () => {
    const onView = vi.fn();
    render(
      <MemoryRouter>
        <CreditNoteList
          creditNotes={SAMPLE_CREDIT_NOTES}
          filters={{ page: 1, limit: 20 }}
          onFilterChange={vi.fn()}
          meta={{ pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } }}
          loading={false}
          onView={onView}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('CN-FY2627-000001')).toBeInTheDocument();
    expect(screen.getByText('Namma Industrial Supplies Pvt Ltd')).toBeInTheDocument();
    expect(screen.getByText('INV-2627-000101')).toBeInTheDocument();

    fireEvent.click(screen.getByText('CN-FY2627-000001'));
    expect(onView).toHaveBeenCalledTimes(1);
  });

  it('3. CreditNoteDetail renders line snapshots, GST breakdown, and timeline', async () => {
    vi.spyOn(api, 'fetchCreditNoteById').mockResolvedValue({ data: SAMPLE_CREDIT_NOTES[0] });

    render(
      <MemoryRouter>
        <CreditNoteDetail
          creditNoteId="cn-001"
          token="test-token"
          organizationId="test-org"
          onBack={vi.fn()}
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Namma Industrial Supplies Pvt Ltd')).toBeInTheDocument();
    });

    expect(screen.getByText(/Cauvery Precision Sensor S1/)).toBeInTheDocument();
    expect(screen.getByText(/CGST \(9\.00%\)/)).toBeInTheDocument();
    expect(screen.getByText('Issued by Kavya Hegde')).toBeInTheDocument();
  });
});
