import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { PaymentDashboard } from '../PaymentDashboard.jsx';
import { PaymentList } from '../PaymentList.jsx';
import { RecordPaymentModal } from '../RecordPaymentModal.jsx';
import { AllocatePaymentModal } from '../AllocatePaymentModal.jsx';
import { PaymentDetail } from '../PaymentDetail.jsx';
import { PaymentReceiptModal } from '../PaymentReceiptModal.jsx';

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

const SAMPLE_PAYMENTS = [
  {
    id: 'pay-1',
    payment_reference: 'PAY-000001',
    customer_id: 'cust-1',
    customer_name_snapshot: 'Acme Logistics Ltd',
    payment_date: '2026-11-20',
    amount: '15000.00',
    allocated_amount: '10000.00',
    currency: 'INR',
    payment_method: 'bank_transfer',
    payment_status: 'partially_allocated',
    external_reference: 'UTR-112233'
  },
  {
    id: 'pay-2',
    payment_reference: 'PAY-000002',
    customer_id: 'cust-2',
    customer_name_snapshot: 'Beta Technologies',
    payment_date: '2026-11-21',
    amount: '5000.00',
    allocated_amount: '5000.00',
    currency: 'INR',
    payment_method: 'upi',
    payment_status: 'fully_allocated',
    external_reference: 'UPI-998877'
  }
];

describe('Payments UI — Components, Dashboards, Modals & RBAC Controls', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders PaymentDashboard with accurate KPI statistics', () => {
    const stats = {
      totalRecordedAmount: '20000.00',
      totalAllocatedAmount: '15000.00',
      totalUnallocatedAmount: '5000.00',
      paymentCount: 2,
      statusCounts: {
        unallocated: 0,
        partially_allocated: 1,
        fully_allocated: 1,
        reversed: 0
      }
    };

    render(<PaymentDashboard stats={stats} />);

    expect(screen.getByText('Total Collected')).toBeInTheDocument();
    expect(screen.getByText('INR 20000.00')).toBeInTheDocument();
    expect(screen.getByText('Allocated to Invoices')).toBeInTheDocument();
    expect(screen.getByText('INR 15000.00')).toBeInTheDocument();
    expect(screen.getByText('Unallocated Available')).toBeInTheDocument();
    expect(screen.getByText('INR 5000.00')).toBeInTheDocument();
  });

  it('renders PaymentList table with payment reference, method, amounts, and filters', () => {
    const onSelect = vi.fn();
    const onAllocate = vi.fn();
    const onViewReceipt = vi.fn();
    const onFilterChange = vi.fn();

    const auth = makeAuth(['payments.read', 'payments.allocate']);

    render(
      <PaymentList
        payments={SAMPLE_PAYMENTS}
        loading={false}
        filters={{ search: '' }}
        onFilterChange={onFilterChange}
        meta={{ total: 2, page: 1, totalPages: 1 }}
        auth={auth}
        onSelectPayment={onSelect}
        onAllocatePayment={onAllocate}
        onViewReceipt={onViewReceipt}
      />
    );

    expect(screen.getByText('PAY-000001')).toBeInTheDocument();
    expect(screen.getByText('Acme Logistics Ltd')).toBeInTheDocument();
    expect(screen.getByText('PAY-000002')).toBeInTheDocument();
    expect(screen.getByText('Beta Technologies')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search reference/i);
    fireEvent.change(searchInput, { target: { value: 'Acme' } });
    expect(onFilterChange).toHaveBeenCalledWith({ search: 'Acme', page: 1 });
  });

  it('submits RecordPaymentModal with validated inputs', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <RecordPaymentModal
        isOpen={true}
        onClose={onClose}
        onSubmit={onSubmit}
        customers={[{ id: 'cust-1', name: 'Acme Logistics Ltd' }]}
        invoices={[]}
      />
    );

    expect(screen.getByText('Record Customer Payment')).toBeInTheDocument();

    // Select customer
    fireEvent.change(screen.getByLabelText(/Customer/i), {
      target: { value: 'cust-1' }
    });

    // Enter amount
    fireEvent.change(screen.getByPlaceholderText('0.00'), {
      target: { value: '12000.00' }
    });

    // Submit form
    fireEvent.click(screen.getByRole('button', { name: 'Record Payment' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: 'cust-1',
        amount: '12000.00',
        paymentMethod: 'bank_transfer'
      })
    );
  });

  it('validates AllocatePaymentModal and rejects amount exceeding remaining balance', async () => {
    const onSubmit = vi.fn();
    const onClose = vi.fn();

    render(
      <AllocatePaymentModal
        isOpen={true}
        onClose={onClose}
        payment={{
          id: 'pay-1',
          payment_reference: 'PAY-000001',
          amount: '10000.00',
          allocated_amount: '6000.00',
          currency: 'INR'
        }}
        invoices={[
          {
            id: 'inv-1',
            invoice_number: 'INV-000010',
            balance_due: '5000.00',
            currency: 'INR'
          }
        ]}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText('PAY-000001')).toBeInTheDocument();
    expect(screen.getByText('INR 4000.00')).toBeInTheDocument(); // Available balance

    // Select invoice
    fireEvent.change(screen.getByLabelText(/Select Invoice to Settle/i), {
      target: { value: 'inv-1' }
    });

    // Enter amount higher than 4000 (e.g. 5000)
    const amountInput = screen.getByPlaceholderText('0.00');
    fireEvent.change(amountInput, { target: { value: '5000.00' } });

    // Submit
    const form = screen.getByRole('button', { name: 'Confirm Allocation' }).closest('form');
    fireEvent.submit(form);

    // Should show validation error, not call onSubmit
    expect(screen.getByText(/Allocation cannot exceed available payment balance/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('renders PaymentDetail with metadata, allocations, and permission-guarded actions', () => {
    const payment = {
      ...SAMPLE_PAYMENTS[0],
      allocations: [
        {
          id: 'alloc-1',
          invoice_id: 'inv-1',
          invoice_number_snapshot: 'INV-000001',
          allocated_amount: '10000.00',
          currency: 'INR',
          allocation_status: 'active',
          allocated_at: '2026-11-20T10:00:00Z'
        }
      ],
      reversals: [],
      refunds: [],
      activities: []
    };

    const auth = makeAuth(['payments.read', 'payments.allocate', 'payments.reverse', 'payments.refund']);

    render(
      <PaymentDetail
        payment={payment}
        auth={auth}
        onBack={vi.fn()}
        onAllocate={vi.fn()}
        onReversePayment={vi.fn()}
        onReverseAllocation={vi.fn()}
        onRefund={vi.fn()}
        onViewReceipt={vi.fn()}
      />
    );

    expect(screen.getByText('PAY-000001')).toBeInTheDocument();
    expect(screen.getByText('INV-000001')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Allocate to Invoices/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reverse Payment/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Record Refund/i })).toBeInTheDocument();
  });

  it('renders PaymentReceiptModal with printable receipt metadata', () => {
    const receipt = {
      receiptNumber: 'REC-PAY-000001',
      paymentReference: 'PAY-000001',
      date: '2026-11-20',
      customer: {
        name: 'Acme Logistics Ltd'
      },
      paymentDetails: {
        amount: '15000.00',
        currency: 'INR',
        method: 'bank_transfer',
        externalReference: 'UTR-998877'
      },
      allocations: [
        {
          id: 'a1',
          invoiceNumber: 'INV-000001',
          amount: '10000.00',
          currency: 'INR'
        }
      ],
      generatedAt: new Date().toISOString()
    };

    render(
      <PaymentReceiptModal
        isOpen={true}
        onClose={vi.fn()}
        receipt={receipt}
      />
    );

    expect(screen.getByText('REC-PAY-000001')).toBeInTheDocument();
    expect(screen.getByText('Acme Logistics Ltd')).toBeInTheDocument();
    expect(screen.getByText('INR 15000.00')).toBeInTheDocument();
    expect(screen.getByText('UTR-998877')).toBeInTheDocument();
    expect(screen.getByText('INV-000001')).toBeInTheDocument();
  });

  it('prefers canonical individual customer_name over stale customer_name_snapshot in list and detail', () => {
    const auth = makeAuth(['payments.read']);
    const paymentWithCanonical = {
      ...SAMPLE_PAYMENTS[0],
      customer_name_snapshot: 'Ananya Provision Mart',
      customer_name: 'Ramesh Kumar'
    };

    render(
      <PaymentList
        payments={[paymentWithCanonical]}
        loading={false}
        filters={{ search: '' }}
        onFilterChange={vi.fn()}
        meta={{ total: 1, page: 1, totalPages: 1 }}
        auth={auth}
        onSelectPayment={vi.fn()}
        onAllocatePayment={vi.fn()}
        onViewReceipt={vi.fn()}
      />
    );

    expect(screen.getByText('Ramesh Kumar')).toBeInTheDocument();
    expect(screen.queryByText('Ananya Provision Mart')).not.toBeInTheDocument();

    cleanup();

    render(
      <PaymentDetail
        payment={paymentWithCanonical}
        auth={auth}
        onBack={vi.fn()}
        onAllocate={vi.fn()}
        onReversePayment={vi.fn()}
        onReverseAllocation={vi.fn()}
        onRefund={vi.fn()}
        onViewReceipt={vi.fn()}
      />
    );

    expect(screen.getByText('Ramesh Kumar')).toBeInTheDocument();
    expect(screen.queryByText('Ananya Provision Mart')).not.toBeInTheDocument();
  });
});
