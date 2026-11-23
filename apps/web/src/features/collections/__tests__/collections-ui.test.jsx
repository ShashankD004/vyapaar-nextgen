import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CollectionsDashboard } from '../CollectionsDashboard.jsx';
import { CreateCaseModal } from '../CreateCaseModal.jsx';
import { PromiseModal } from '../PromiseModal.jsx';
import { DisputeModal } from '../DisputeModal.jsx';
import { TaskModal } from '../TaskModal.jsx';

const SAMPLE_DASHBOARD = {
  kpis: {
    totalOpenCases: 14,
    criticalCasesCount: 3,
    highPriorityCasesCount: 5,
    unassignedCasesCount: 2,
    overdueTasksCount: 4,
    tasksDueTodayCount: 6,
    promisesDueTodayCount: 2,
    upcomingPromisesCount: 7,
    brokenPromisesCount: 1,
    activeDisputesCount: 2
  },
  aging: {
    reports: {
      INR: {
        totalOutstanding: '1450000.00',
        totalOverdue: '820000.00',
        buckets: {
          not_yet_due: { totalAmount: '630000.00', count: 8 },
          '1_30': { totalAmount: '350000.00', count: 4 },
          '31_60': { totalAmount: '240000.00', count: 2 },
          '61_90': { totalAmount: '110000.00', count: 1 },
          '91_120': { totalAmount: '70000.00', count: 1 },
          over_120: { totalAmount: '50000.00', count: 1 }
        }
      }
    }
  }
};

const SAMPLE_CASE = {
  id: 'case-12345',
  case_reference: 'CAS-202611-00001',
  customer_id: 'cust-123',
  invoice_id: 'inv-456',
  outstanding_amount_snapshot: '75000.00',
  currency: 'INR',
  priority: 'high',
  priority_score: 72,
  case_status: 'open',
  opened_at: '2026-11-20T10:00:00Z'
};

describe('Collections Feature UI Tests', () => {
  afterEach(() => {
    cleanup();
  });

  it('UI-1: CollectionsDashboard renders KPI metrics and aging buckets accurately', () => {
    render(<CollectionsDashboard dashboardData={SAMPLE_DASHBOARD} />);

    expect(screen.getByText('Total Open Cases')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText('Critical Priority Cases')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Promises Due Today')).toBeInTheDocument();
    expect(screen.getByText('Active Disputes')).toBeInTheDocument();

    // Check aging buckets
    expect(screen.getByText('Receivables Aging Portfolio (INR)')).toBeInTheDocument();
    expect(screen.getByText('Not Yet Due')).toBeInTheDocument();
    expect(screen.getByText('1–30 Days')).toBeInTheDocument();
    expect(screen.getByText('31–60 Days')).toBeInTheDocument();
  });

  it('UI-2: CreateCaseModal opens, displays customer selector, and submits valid case', () => {
    const handleClose = vi.fn();
    const handleSubmit = vi.fn();

    const customers = [
      { id: 'c1', customer_name: 'Acme Corp', customer_code: 'CUST-001' }
    ];

    render(
      <CreateCaseModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        customers={customers}
        invoices={[]}
      />
    );

    expect(screen.getByText('Open Collection Case')).toBeInTheDocument();
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'c1' } });

    const submitBtn = screen.getByText('Open Case');
    fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith({
      customerId: 'c1',
      invoiceId: null,
      caseType: 'customer_level',
      notes: null
    });
  });

  it('UI-3: PromiseModal captures amount, payment date, and source', () => {
    const handleClose = vi.fn();
    const handleSubmit = vi.fn();

    render(
      <PromiseModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        collectionCase={SAMPLE_CASE}
      />
    );

    expect(screen.getByText('Record Promise-to-Pay')).toBeInTheDocument();

    // Fill date
    const dateInput = screen.getByLabelText(/Promised Payment Date/i);
    fireEvent.change(dateInput, { target: { value: '2026-11-30' } });

    const submitBtn = screen.getByText('Save Promise');
    fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        caseId: 'case-12345',
        promisedAmount: '75000.00',
        promisedPaymentDate: '2026-11-30'
      })
    );
  });

  it('UI-4: DisputeModal renders dispute type selector and triggers dispute opening', () => {
    const handleClose = vi.fn();
    const handleSubmit = vi.fn();

    render(
      <DisputeModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        collectionCase={SAMPLE_CASE}
      />
    );

    expect(screen.getByText('Log Billing Dispute')).toBeInTheDocument();

    const descInput = screen.getByPlaceholderText(/State customer claim/i);
    fireEvent.change(descInput, { target: { value: 'Invoice tax calculation mismatch' } });

    const submitBtn = screen.getByText('Open Dispute');
    fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        caseId: 'case-12345',
        disputeAmount: '75000.00',
        description: 'Invoice tax calculation mismatch'
      })
    );
  });

  it('UI-5: TaskModal validates task title, due date, and dispatches task creation', () => {
    const handleClose = vi.fn();
    const handleSubmit = vi.fn();

    render(
      <TaskModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        collectionCase={SAMPLE_CASE}
      />
    );

    expect(screen.getByText('New Collection Task')).toBeInTheDocument();

    const titleInput = screen.getByPlaceholderText(/Weekly payment reminder/i);
    fireEvent.change(titleInput, { target: { value: 'Call finance director' } });

    const dateInput = screen.getByLabelText(/Due Date/i);
    fireEvent.change(dateInput, { target: { value: '2026-11-28T14:00' } });

    const submitBtn = screen.getByText('Create Task');
    fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        caseId: 'case-12345',
        taskTitle: 'Call finance director'
      })
    );
  });
});
