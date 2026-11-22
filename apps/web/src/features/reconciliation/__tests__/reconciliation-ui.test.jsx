import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ReconciliationDashboard } from '../ReconciliationDashboard.jsx';
import { BankAccountModal } from '../BankAccountModal.jsx';
import { StatementUploadModal } from '../StatementUploadModal.jsx';
import { MatchingWorkspace } from '../MatchingWorkspace.jsx';
import { ExceptionModal } from '../ExceptionModal.jsx';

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

const SAMPLE_STATS = {
  completionRate: 75,
  matchedTransactions: 15,
  totalTransactions: 20,
  bankAccountsCount: 3,
  statementsCount: 5,
  unmatchedTransactions: 5,
  unmatchedPaymentsCount: 2,
  openExceptionsCount: 1,
  currencyBreakdowns: [
    {
      currency: 'INR',
      matchedAmount: '150000.00',
      unmatchedAmount: '45000.00'
    }
  ]
};

const SAMPLE_ACCOUNTS = [
  {
    id: 'acc-1',
    account_name: 'HDFC Operating Account',
    bank_name: 'HDFC Bank',
    account_identifier_masked: '••••4567',
    account_currency: 'INR',
    account_type: 'current',
    current_balance: '1250000.00',
    is_active: true
  },
  {
    id: 'acc-2',
    account_name: 'ICICI Current Account',
    bank_name: 'ICICI Bank',
    account_identifier_masked: '••••8901',
    account_currency: 'INR',
    account_type: 'current',
    current_balance: '820000.00',
    is_active: true
  }
];

const SAMPLE_TRANSACTIONS = [
  {
    id: 'tx-1',
    transaction_date: '2026-11-20',
    transaction_type: 'credit',
    amount: '15000.00',
    currency: 'INR',
    description: 'NEFT CR ACME LOGISTICS INV-0010',
    transaction_reference: 'UTR12345678',
    matching_status: 'unmatched'
  }
];

const SAMPLE_CANDIDATES = [
  {
    payment: {
      id: 'pay-1',
      payment_reference: 'PAY-000010',
      payment_date: '2026-11-20',
      amount: '15000.00',
      currency: 'INR',
      customer_name_snapshot: 'Acme Logistics Ltd',
      payment_method: 'bank_transfer',
      unallocated_amount: '15000.00'
    },
    confidenceScore: 100,
    ruleApplied: 'Rule 1: Exact Reference, Amount & Currency Match',
    matchReason: 'Exact bank reference match with matching amount and currency'
  }
];

describe('Reconciliation UI — Components, Dashboards, Modals & Workspaces', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders ReconciliationDashboard with KPI statistics and progress metrics', () => {
    render(
      <ReconciliationDashboard
        stats={SAMPLE_STATS}
        onUploadStatement={vi.fn()}
        onNewBankAccount={vi.fn()}
        onOpenMatching={vi.fn()}
      />
    );

    expect(screen.getByText('Reconciliation Progress')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Active Bank Accounts')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Unmatched Transactions')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Open Exceptions')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('submits BankAccountModal with validated account fields', () => {
    const onSave = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <BankAccountModal
        isOpen={true}
        onClose={onClose}
        onSave={onSave}
      />
    );

    expect(screen.getByText('Configure New Bank Account')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('e.g. HDFC Operating Account'), {
      target: { value: 'Axis Main Operations' }
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. HDFC Bank, ICICI Bank'), {
      target: { value: 'Axis Bank' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter full bank account number'), {
      target: { value: '912345678901234' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        account_name: 'Axis Main Operations',
        bank_name: 'Axis Bank',
        account_number: '912345678901234',
        account_currency: 'INR'
      })
    );
  });

  it('handles StatementUploadModal 3-step import wizard navigation and inspection', async () => {
    const onClose = vi.fn();
    const onInspect = vi.fn().mockResolvedValue({
      headers: ['Txn Date', 'Narration', 'Chq Ref', 'Withdrawal', 'Deposit'],
      totalRows: 12,
      previewRows: [
        { 'Txn Date': '2026-11-20', 'Narration': 'CR NEFT', 'Chq Ref': 'REF01', 'Deposit': '15000' }
      ]
    });
    const onProcess = vi.fn().mockResolvedValue({});

    render(
      <StatementUploadModal
        isOpen={true}
        onClose={onClose}
        bankAccounts={SAMPLE_ACCOUNTS}
        onInspect={onInspect}
        onProcess={onProcess}
      />
    );

    expect(screen.getByText('Import Bank Statement')).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of 3: Upload File/i)).toBeInTheDocument();

    // Select account
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'acc-1' }
    });

    // Provide CSV text
    const textarea = screen.getByPlaceholderText(/Date,Description,Reference/i);
    fireEvent.change(textarea, {
      target: { value: 'Txn Date,Narration,Chq Ref,Withdrawal,Deposit\n2026-11-20,CR NEFT,REF01,,15000' }
    });

    // Click Next: Map Columns
    const nextBtn = screen.getByRole('button', { name: /Next: Map Columns/i });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(onInspect).toHaveBeenCalledWith({
        csv_content: 'Txn Date,Narration,Chq Ref,Withdrawal,Deposit\n2026-11-20,CR NEFT,REF01,,15000',
        file_format: 'csv'
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Step 2 of 3: Map Columns/i)).toBeInTheDocument();
    });
  });

  it('renders MatchingWorkspace split-view and handles match confirmation', () => {
    const onSelectTx = vi.fn();
    const onConfirm = vi.fn();
    const onAutoMatch = vi.fn();
    const onCreateExc = vi.fn();
    const auth = makeAuth(['reconciliation.matches.create']);

    render(
      <MatchingWorkspace
        transactions={SAMPLE_TRANSACTIONS}
        onSelectTransaction={onSelectTx}
        selectedTransaction={SAMPLE_TRANSACTIONS[0]}
        candidates={SAMPLE_CANDIDATES}
        candidatesLoading={false}
        onConfirmMatch={onConfirm}
        onReverseMatch={vi.fn()}
        onRunAutoMatching={onAutoMatch}
        onCreateException={onCreateExc}
        auth={auth}
      />
    );

    expect(screen.getByText(/Bank Statement Transactions \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('NEFT CR ACME LOGISTICS INV-0010')).toBeInTheDocument();
    expect(screen.getByText('Recorded Payment Candidates')).toBeInTheDocument();
    expect(screen.getByText('PAY-000010')).toBeInTheDocument();
    expect(screen.getByText('Score: 100%')).toBeInTheDocument();
    expect(screen.getByText(/Rule 1: Exact Reference, Amount & Currency Match/i)).toBeInTheDocument();

    // Confirm Match
    const confirmBtn = screen.getByRole('button', { name: /Confirm Match/i });
    fireEvent.click(confirmBtn);

    expect(onConfirm).toHaveBeenCalledWith(
      SAMPLE_TRANSACTIONS[0],
      SAMPLE_CANDIDATES[0].payment,
      SAMPLE_CANDIDATES[0]
    );
  });

  it('submits ExceptionModal with resolution audit notes', () => {
    const onResolve = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();
    const exception = {
      id: 'exc-1',
      exception_number: 'EXC-202611-0001',
      exception_type: 'unmatched_bank_credit',
      amount: '5000.00',
      currency: 'INR',
      status: 'open',
      description: 'Unidentified bank credit received from unknown counterparty',
      discrepancy_amount: '5000.00'
    };

    render(
      <ExceptionModal
        isOpen={true}
        onClose={onClose}
        exception={exception}
        onResolve={onResolve}
      />
    );

    expect(screen.getByText('Resolve Reconciliation Exception')).toBeInTheDocument();
    expect(screen.getByText('Unidentified bank credit received from unknown counterparty')).toBeInTheDocument();

    const notesInput = screen.getByPlaceholderText(/Detail the investigation findings/i);
    fireEvent.change(notesInput, {
      target: { value: 'Confirmed with customer, advance payment recorded in ERP.' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Confirm Resolution/i }));

    expect(onResolve).toHaveBeenCalledWith('exc-1', {
      resolution_notes: 'Confirmed with customer, advance payment recorded in ERP.'
    });
  });
});
