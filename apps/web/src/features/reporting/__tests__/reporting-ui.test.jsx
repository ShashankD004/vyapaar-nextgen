import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ReportingPage } from '../ReportingPage.jsx';
import * as api from '../../../services/api.js';

vi.mock('../../../services/api.js', async () => {
  const actual = await vi.importActual('../../../services/api.js');
  return {
    ...actual,
    fetchReportCatalogue: vi.fn(),
    fetchReportExecutions: vi.fn(),
    fetchReportSchedules: vi.fn(),
    runReport: vi.fn(),
    createReportSchedule: vi.fn(),
    updateReportSchedule: vi.fn(),
    deleteReportSchedule: vi.fn(),
    downloadReportFile: vi.fn()
  };
});

describe('Module 19 — Reporting UI', () => {
  const sampleCatalogue = [
    {
      code: 'ar_summary',
      name: 'Accounts Receivable Summary',
      category: 'financial',
      description: 'Currency-grouped open receivables summary.',
      supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
      defaultColumns: [
        { key: 'currency', label: 'Currency' },
        { key: 'totalOutstanding', label: 'Total Outstanding' }
      ]
    },
    {
      code: 'collections_performance',
      name: 'Collections Performance',
      category: 'collections',
      description: 'Collections tasks & recovery performance.',
      supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
      defaultColumns: [{ key: 'collectorName', label: 'Collector' }]
    }
  ];

  const sampleExecution = {
    id: 'exec-1',
    reportCode: 'ar_summary',
    format: 'json',
    status: 'completed',
    rowCount: 1,
    timezone: 'Asia/Kolkata',
    resultPayload: {
      columns: [
        { key: 'customerName', label: 'Customer' },
        { key: 'currency', label: 'Currency' },
        { key: 'totalOutstanding', label: 'Total Outstanding' }
      ],
      rows: [
        {
          customerName: 'Namma Industrial Supplies',
          currency: 'INR',
          totalOutstanding: '125000.00'
        }
      ],
      currencyTotals: {
        INR: { totalOutstanding: '125000.00' }
      }
    }
  };

  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchReportCatalogue.mockResolvedValue({ data: sampleCatalogue });
    api.fetchReportExecutions.mockResolvedValue({ data: [sampleExecution] });
    api.fetchReportSchedules.mockResolvedValue({
      data: [
        {
          id: 'sched-1',
          name: 'Bengaluru Daily AR Digest',
          reportCode: 'ar_summary',
          frequency: 'daily',
          format: 'xlsx',
          timezone: 'Asia/Kolkata',
          isActive: true
        }
      ]
    });
    api.runReport.mockResolvedValue({ data: sampleExecution });
  });

  it('renders reporting catalogue, executes a report, and displays tabular Karnataka data', async () => {
    render(<ReportingPage token="tok-1" organizationId="org-ka-1" />);

    expect((await screen.findAllByText('Accounts Receivable Summary')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('Collections Performance')).length).toBeGreaterThan(0);

    const runButtons = screen.getAllByRole('button', { name: /run report/i });
    fireEvent.click(runButtons[0]);

    expect(await screen.findByText('Execute Report')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /execute report/i }));

    await waitFor(() => {
      expect(api.runReport).toHaveBeenCalledWith(
        'ar_summary',
        expect.objectContaining({ format: 'json', timezone: 'Asia/Kolkata' }),
        'tok-1',
        'org-ka-1'
      );
    });

    expect(await screen.findByText('Namma Industrial Supplies')).toBeInTheDocument();
    expect(screen.getAllByText('125000.00').length).toBeGreaterThan(0);
  });

  it('switches to Schedules tab and renders active scheduled reports', async () => {
    render(<ReportingPage token="tok-1" organizationId="org-ka-1" />);

    expect((await screen.findAllByText('Accounts Receivable Summary')).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /schedules/i }));

    expect(await screen.findByText('Bengaluru Daily AR Digest')).toBeInTheDocument();
  });
});
