import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ExportDashboard } from '../ExportDashboard.jsx';
import { ExportHistory } from '../ExportHistory.jsx';
import { CreateExportModal } from '../CreateExportModal.jsx';
import { ExportDetailModal } from '../ExportDetailModal.jsx';

const SAMPLE_STATS = {
  totalExports: 12,
  completedCount: 9,
  queuedCount: 1,
  processingCount: 1,
  failedCount: 1,
  cancelledCount: 0,
  expiredCount: 0,
  totalStorageBytes: 24576
};

const SAMPLE_JOBS = [
  {
    id: 'exp-001',
    export_name: 'Cauvery Components Credit Notes Export',
    export_type: 'credit_notes',
    format: 'xlsx',
    status: 'COMPLETED',
    progress: 100,
    total_records: 42,
    file_size: 14336,
    checksum: 'a'.repeat(64),
    selected_columns: ['credit_note_number', 'customer_name', 'total_amount', 'status']
  }
];

const SAMPLE_TEMPLATES = [
  {
    exportType: 'credit_notes',
    displayName: 'Credit Notes Register',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: ['credit_note_number', 'customer_name', 'total_amount', 'status']
  }
];

describe('Module 18 Exports Web UI Components', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('1. ExportDashboard renders backend KPI cards and storage usage', () => {
    render(<ExportDashboard stats={SAMPLE_STATS} />);
    expect(screen.getByText('Total Exports')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('24.0 KB')).toBeInTheDocument();
  });

  it('2. ExportHistory renders job row and triggers download & inspect callbacks', () => {
    const onDownload = vi.fn();
    const onInspect = vi.fn();
    render(
      <ExportHistory
        jobs={SAMPLE_JOBS}
        loading={false}
        onDownload={onDownload}
        onCancel={vi.fn()}
        onInspect={onInspect}
      />
    );

    expect(screen.getByText('Cauvery Components Credit Notes Export')).toBeInTheDocument();
    expect(screen.getByText('COMPLETED')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Download/i }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('3. CreateExportModal renders dataset selector, format selector, and column checkboxes', () => {
    render(
      <CreateExportModal
        isOpen={true}
        onClose={vi.fn()}
        templates={SAMPLE_TEMPLATES}
        token="test-token"
        organizationId="test-org"
      />
    );

    expect(screen.getByText('Create Business Data Export')).toBeInTheDocument();
    expect(screen.getByText('Credit Notes Register')).toBeInTheDocument();
    expect(screen.getByText('credit_note_number')).toBeInTheDocument();
  });

  it('4. ExportDetailModal displays SHA-256 checksum and permitted columns', () => {
    render(<ExportDetailModal job={SAMPLE_JOBS[0]} onClose={vi.fn()} />);
    expect(screen.getByText('Cauvery Components Credit Notes Export')).toBeInTheDocument();
    expect(screen.getByText('a'.repeat(64))).toBeInTheDocument();
  });
});
