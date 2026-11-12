import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { InvoiceList } from '../InvoiceList.jsx';
import { InvoiceDraftModal } from '../InvoiceDraftModal.jsx';
import { InvoiceDetail } from '../InvoiceDetail.jsx';
import { InvoicePreviewModal } from '../InvoicePreviewModal.jsx';
import { PERMISSIONS } from '../../access-control/index.js';
import * as api from '../../../services/api.js';

function makeAuth(granted = []) {
  const set = new Set(granted);
  return {
    loading: false,
    permissions: granted,
    can: (p) => set.has(p),
    hasPermission: (p) => set.has(p),
    hasAnyPermission: (list) => list.some((p) => set.has(p)),
    hasAllPermissions: (list) => list.every((p) => set.has(p))
  };
}

const SAMPLE_INVOICES = [
  {
    id: 'inv-1',
    invoice_number: 'INV-000001',
    draft_reference: 'DRF-1111',
    customer_id: 'cust-1',
    customer_name: 'Acme Enterprise Pvt Ltd',
    customer_gstin: '29ABCDE1234F1Z5',
    issue_date: '2026-10-01',
    due_date: '2026-10-15',
    currency: 'INR',
    grand_total: '11800.00',
    balance_due: '11800.00',
    status: 'issued',
    is_overdue: true
  },
  {
    id: 'inv-2',
    invoice_number: null,
    draft_reference: 'DRF-2222',
    customer_id: 'cust-2',
    customer_name: 'Delta Systems',
    issue_date: '2026-11-10',
    due_date: '2026-12-10',
    currency: 'USD',
    grand_total: '500.00',
    balance_due: '0.00',
    status: 'draft',
    is_overdue: false
  }
];

describe('Invoices UI - Components, Permissions & Workflows', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders invoice list with overdue indicator, empty/loading states, search/filters, and permission gating', () => {
    const onFilterChange = vi.fn();
    const ownerAuth = makeAuth([
      PERMISSIONS.INVOICES_READ,
      PERMISSIONS.INVOICES_ISSUE,
      PERMISSIONS.INVOICES_DELETE_DRAFT,
      PERMISSIONS.INVOICES_EXPORT
    ]);

    const { rerender } = render(
      <InvoiceList
        invoices={[]}
        filters={{ page: 1, limit: 20 }}
        onFilterChange={onFilterChange}
        loading={true}
        auth={ownerAuth}
        onView={vi.fn()}
        onIssue={vi.fn()}
        onDownloadPdf={vi.fn()}
      />
    );
    expect(screen.getByText('Loading invoices...')).toBeInTheDocument();

    rerender(
      <InvoiceList
        invoices={[]}
        filters={{ page: 1, limit: 20 }}
        onFilterChange={onFilterChange}
        loading={false}
        auth={ownerAuth}
        onView={vi.fn()}
        onIssue={vi.fn()}
        onDownloadPdf={vi.fn()}
      />
    );
    expect(screen.getByText('No invoices found')).toBeInTheDocument();

    rerender(
      <InvoiceList
        invoices={SAMPLE_INVOICES}
        customers={[{ id: 'cust-1', customer_name: 'Acme Enterprise Pvt Ltd' }]}
        filters={{ page: 1, limit: 20 }}
        onFilterChange={onFilterChange}
        loading={false}
        auth={ownerAuth}
        onView={vi.fn()}
        onPreview={vi.fn()}
        onIssue={vi.fn()}
        onDeleteDraft={vi.fn()}
        onDownloadPdf={vi.fn()}
      />
    );

    expect(screen.getByText('INV-000001')).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByTitle('Issue official invoice')).toBeInTheDocument();
    expect(screen.getByTitle('Delete draft')).toBeInTheDocument();

    // Filter interactions
    fireEvent.change(screen.getByLabelText('Search invoices'), { target: { value: 'INV-000' } });
    expect(onFilterChange).toHaveBeenCalledWith(expect.objectContaining({ q: 'INV-000', page: 1 }));

    fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'issued' } });
    expect(onFilterChange).toHaveBeenCalledWith(expect.objectContaining({ status: 'issued', page: 1 }));

    // Viewer lacks issue/delete_draft buttons
    const viewerAuth = makeAuth([PERMISSIONS.INVOICES_READ]);
    rerender(
      <InvoiceList
        invoices={SAMPLE_INVOICES}
        filters={{ page: 1, limit: 20 }}
        onFilterChange={onFilterChange}
        loading={false}
        auth={viewerAuth}
        onView={vi.fn()}
        onIssue={vi.fn()}
        onDeleteDraft={vi.fn()}
        onDownloadPdf={vi.fn()}
      />
    );
    expect(screen.queryByTitle('Issue official invoice')).toBeNull();
    expect(screen.queryByTitle('Delete draft')).toBeNull();
  });

  it('supports draft line item add/remove, validation errors, and submission', async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('Customer credit limit exceeded')).mockResolvedValueOnce(undefined);
    const onClose = vi.fn();

    render(
      <InvoiceDraftModal
        isOpen={true}
        editingInvoice={null}
        customers={[{ id: '11111111-1111-4111-8111-111111111111', customer_code: 'CUS-000001', customer_name: 'Acme Ltd' }]}
        products={[{ id: '22222222-2222-4222-8222-222222222222', sku: 'PRD-001', name: 'SaaS License', selling_price: '1000.00' }]}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    );

    // Add a second line item
    fireEvent.click(screen.getByRole('button', { name: /add line/i }));
    const qtyInputs = screen.getAllByRole('spinbutton');
    expect(qtyInputs.length).toBeGreaterThanOrEqual(7); // 1 payment terms + 2 * 3 line number inputs

    // Remove the second line item explicitly
    fireEvent.click(screen.getByLabelText('Remove line 2'));

    // Select customer and enter manual line description
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: '11111111-1111-4111-8111-111111111111' } });
    fireEvent.change(selects[2], { target: { value: '22222222-2222-4222-8222-222222222222' } });

    // Submit 1 shows backend validation error clearly
    fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    await waitFor(() => {
      expect(screen.getByText('Customer credit limit exceeded')).toBeInTheDocument();
    });

    // Submit 2 succeeds
    fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('displays preview modal and requires confirmation dialog before issuing an invoice', async () => {
    const draftDetail = {
      id: 'inv-draft-1',
      invoice_number: null,
      draft_reference: 'DRF-9999',
      customer_name: 'Zenith Global',
      supply_type: 'intra_state',
      issue_date: '2026-11-12',
      due_date: '2026-12-12',
      currency: 'INR',
      subtotal: '1000.00',
      discount_total: '0.00',
      taxable_amount: '1000.00',
      tax_total: '180.00',
      round_off: '0.00',
      grand_total: '1180.00',
      paid_amount: '0.00',
      balance_due: '0.00',
      status: 'draft',
      lines: [
        {
          id: 'l-1',
          line_number: 1,
          name_snapshot: 'Advisory',
          quantity: '1.0000',
          unit_price: '1000.0000',
          tax_rate: '18.00',
          tax_amount: '180.00',
          line_total: '1180.00'
        }
      ],
      taxSnapshots: [
        { id: 't-1', tax_component: 'CGST', tax_rate: '9.00', taxable_amount: '1000.00', tax_amount: '90.00' },
        { id: 't-2', tax_component: 'SGST', tax_rate: '9.00', taxable_amount: '1000.00', tax_amount: '90.00' }
      ],
      statusHistory: []
    };

    vi.spyOn(api, 'fetchInvoiceById').mockResolvedValue({ data: draftDetail });
    vi.spyOn(api, 'fetchInvoiceActivity').mockResolvedValue({ data: [] });

    const onIssue = vi.fn().mockResolvedValue(undefined);
    const fullAuth = makeAuth([
      PERMISSIONS.INVOICES_READ,
      PERMISSIONS.INVOICES_UPDATE_DRAFT,
      PERMISSIONS.INVOICES_ISSUE,
      PERMISSIONS.INVOICES_DELETE_DRAFT,
      PERMISSIONS.INVOICES_EXPORT
    ]);

    render(
      <InvoiceDetail
        invoiceId="inv-draft-1"
        token="tok"
        organizationId="org-1"
        auth={fullAuth}
        onBack={vi.fn()}
        onEditDraft={vi.fn()}
        onPreview={vi.fn()}
        onDeleteDraft={vi.fn()}
        onIssue={onIssue}
        onVoid={vi.fn()}
        onRevise={vi.fn()}
        onDownloadPdf={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Zenith Global')).toBeInTheDocument();
    });

    // Clicking Issue Invoice opens confirmation dialog instead of firing immediately
    fireEvent.click(screen.getByRole('button', { name: /issue invoice/i }));
    expect(screen.getByText('Issue Official Invoice')).toBeInTheDocument();
    expect(onIssue).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm & issue/i }));
    await waitFor(() => {
      expect(onIssue).toHaveBeenCalledWith(expect.objectContaining({ id: 'inv-draft-1' }));
    });

    // Preview modal renders stored snapshot and tax summary
    render(
      <InvoicePreviewModal
        previewData={{
          previewMode: true,
          documentTitle: 'PROFORMA / DRAFT INVOICE PREVIEW',
          displayNumber: 'DRF-9999',
          invoice: draftDetail,
          taxSummaryByComponent: { CGST: '90.00', SGST: '90.00' }
        }}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText('PROFORMA / DRAFT INVOICE PREVIEW')).toBeInTheDocument();
    expect(screen.getByText(/Draft preview only/)).toBeInTheDocument();
  });
});
