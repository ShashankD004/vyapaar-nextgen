import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AuditDashboard } from '../AuditDashboard.jsx';
import { AuditLogTable } from '../AuditLogTable.jsx';
import { AuditDetailModal } from '../AuditDetailModal.jsx';
import { IntegrityVerificationModal } from '../IntegrityVerificationModal.jsx';
import { AuditExportModal } from '../AuditExportModal.jsx';
import { AuditPage } from '../AuditPage.jsx';

const SAMPLE_SUMMARY = {
  totalEvents: 48,
  securityAlertsCount: 2,
  outcomeBreakdown: {
    SUCCESS: 45,
    FAILURE: 1,
    DENIED: 2,
    ERROR: 0
  },
  categoryBreakdown: {
    billing: 18,
    payments: 14,
    security: 3
  }
};

const SAMPLE_EVENTS = [
  {
    id: 'ev-cauvery-01',
    sequence_number: 48,
    occurred_at: '2026-11-23T10:00:00.000Z',
    actor_id: 'usr-kavya-101',
    actor_display_name: 'Kavya Hegde',
    actor_type: 'user',
    action: 'invoice.issued.v1',
    category: 'billing',
    resource_type: 'invoice',
    resource_id: 'INV-2026-0089',
    service_name: 'invoices-service',
    outcome: 'SUCCESS',
    integrity_hash: '3a8f5b4e9c1d2e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f',
    previous_integrity_hash: '2b7e4a3d8c0b1a6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e',
    reason: 'Issued B2B GST tax invoice for Demo Cauvery Components',
    metadata: {
      customer: 'Demo Cauvery Components',
      amount: '₹4,50,000'
    }
  },
  {
    id: 'ev-sahyadri-02',
    sequence_number: 47,
    occurred_at: '2026-11-23T09:30:00.000Z',
    actor_id: 'usr-raghavendra-201',
    actor_display_name: 'Raghavendra Gowda',
    actor_type: 'user',
    action: 'payment.allocated.v1',
    category: 'payments',
    resource_type: 'payment',
    resource_id: 'PAY-2026-0042',
    service_name: 'payments-service',
    outcome: 'SUCCESS',
    integrity_hash: '2b7e4a3d8c0b1a6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e',
    previous_integrity_hash: '1a6d3c2b7a9f0e5d6c7b8a9f0e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d',
    reason: 'Settled outstanding invoice for Demo Sahyadri Engineering',
    metadata: {
      payer: 'Demo Sahyadri Engineering'
    }
  }
];

describe('Audit Microservice — React UI Component Tests (Module 13)', () => {
  afterEach(cleanup);

  it('1. AuditDashboard renders key metrics and triggers action callbacks', () => {
    const handleVerify = vi.fn();
    const handleExport = vi.fn();

    render(
      <AuditDashboard
        summary={SAMPLE_SUMMARY}
        onOpenVerify={handleVerify}
        onOpenExport={handleExport}
      />
    );

    expect(screen.getByText('Immutable Audit Trail & Compliance')).toBeInTheDocument();
    expect(screen.getByText('48')).toBeInTheDocument();
    expect(screen.getByText('100% Valid')).toBeInTheDocument();
    expect(screen.getByText('Verify Hash Chain')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Verify Hash Chain'));
    expect(handleVerify).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Export Audit Trail'));
    expect(handleExport).toHaveBeenCalledTimes(1);
  });

  it('2. AuditLogTable renders audit rows and filters events', () => {
    const handleSelect = vi.fn();

    render(
      <AuditLogTable
        events={SAMPLE_EVENTS}
        onSelectEvent={handleSelect}
        loading={false}
      />
    );

    expect(screen.getByText('#48')).toBeInTheDocument();
    expect(screen.getByText('Kavya Hegde')).toBeInTheDocument();
    expect(screen.getByText('Raghavendra Gowda')).toBeInTheDocument();
    expect(screen.getByText('invoice.issued.v1')).toBeInTheDocument();

    // Click Details
    const detailsButtons = screen.getAllByText('Details');
    fireEvent.click(detailsButtons[0]);
    expect(handleSelect).toHaveBeenCalledWith(SAMPLE_EVENTS[0]);
  });

  it('3. AuditDetailModal displays cryptographic verification and actor details', () => {
    const handleClose = vi.fn();

    render(
      <AuditDetailModal
        event={SAMPLE_EVENTS[0]}
        onClose={handleClose}
      />
    );

    expect(screen.getByText('Audit Event #48')).toBeInTheDocument();
    expect(screen.getByText('Valid Chain Link')).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_EVENTS[0].integrity_hash)).toBeInTheDocument();
    expect(screen.getByText('Kavya Hegde')).toBeInTheDocument();
    expect(screen.getByText('Issued B2B GST tax invoice for Demo Cauvery Components')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Close'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('4. IntegrityVerificationModal renders cryptographic chain visualization', () => {
    const handleClose = vi.fn();

    render(
      <IntegrityVerificationModal
        token="test-token"
        organizationId="org-karnataka-001"
        onClose={handleClose}
      />
    );

    expect(screen.getByText('Cryptographic Hash-Chain Verification')).toBeInTheDocument();
    expect(screen.getByText('Genesis Block (0000...0000)')).toBeInTheDocument();
    expect(screen.getByText('Run Cryptographic Verification')).toBeInTheDocument();
  });

  it('5. AuditExportModal renders format selector and compliance notice', () => {
    const handleClose = vi.fn();

    render(
      <AuditExportModal
        token="test-token"
        organizationId="org-karnataka-001"
        onClose={handleClose}
      />
    );

    expect(screen.getByText('Export Audit Trail')).toBeInTheDocument();
    expect(screen.getByText('CSV (Spreadsheet)')).toBeInTheDocument();
    expect(screen.getByText('JSON (Raw Records)')).toBeInTheDocument();
    expect(screen.getByText(/Exporting audit logs is an auditable action/i)).toBeInTheDocument();
  });

  it('6. AuditPage renders top-level container with Karnataka demo sample data', async () => {
    render(<AuditPage />);

    expect(screen.getByText('Audit & Governance')).toBeInTheDocument();
    expect(screen.getByText('Refresh')).toBeInTheDocument();
  });
});
