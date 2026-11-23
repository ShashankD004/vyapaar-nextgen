import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { IntelligenceDashboard } from '../IntelligenceDashboard.jsx';
import { CashRecoveryCopilot } from '../CashRecoveryCopilot.jsx';
import { InvoiceRiskTable } from '../InvoiceRiskTable.jsx';
import { CashRecoveryForecastView } from '../CashRecoveryForecastView.jsx';
import { WhatIfSimulator } from '../WhatIfSimulator.jsx';
import { RecommendationsView } from '../RecommendationsView.jsx';

const SAMPLE_DASHBOARD = {
  kpis: {
    totalAssessedInvoices: 28,
    criticalRiskInvoicesCount: 4,
    highRiskInvoicesCount: 6,
    averagePortfolioRiskScore: 58,
    pendingRecommendationsCount: 5,
    expectedWeeklyRecovery: '250000.00',
    promisedWeeklyRecovery: '45000.00',
    confidenceScore: 88.0
  },
  topRiskInvoices: [
    {
      id: 'inv-1',
      invoice_number: 'INV-2026-0042',
      amount_outstanding: '85000.00',
      risk_score: 82,
      risk_band: 'critical',
      currency: 'INR',
      recommendation_summary: 'Invoice INV-2026-0042 critical risk due to 65 days overdue.'
    }
  ]
};

const SAMPLE_ASSESSMENTS = [
  {
    id: 'a1',
    invoice_number: 'INV-2026-0042',
    amount_outstanding: '85000.00',
    risk_score: 82,
    risk_band: 'critical',
    assessed_at: '2026-11-23T10:00:00Z',
    recommendation_summary: 'High delinquency risk in Karnataka receivables.',
    factor_scores: {
      days_overdue: { score: 20, max: 25, rationale: '65 days overdue' },
      broken_promises: { score: 10, max: 20, rationale: '1 broken promise' }
    }
  }
];

const SAMPLE_FORECAST = {
  forecast_period: 'weekly',
  currency: 'INR',
  conservative_forecast: '180000.00',
  expected_forecast: '250000.00',
  optimistic_forecast: '320000.00',
  promised_amount: '45000.00',
  confidence_score: 88.0,
  factors: { portfolioAgingHealth: 'Healthy' }
};

const SAMPLE_RECOMMENDATIONS = [
  {
    id: 'rec-1',
    title: 'Issue Formal Demand Letter: Demo Cauvery Components',
    recommendation_type: 'send_demand_letter',
    priority: 'critical',
    rationale: 'Invoice INV-2026-0042 is 65 days overdue with broken commitments.',
    suggested_action: 'Issue formal demand notice to Kavya Hegde with 7-day cure period.',
    status: 'pending'
  }
];

describe('Intelligence Feature UI Tests (Module 12)', () => {
  afterEach(() => {
    cleanup();
  });

  it('UI-1: IntelligenceDashboard renders portfolio risk score, critical invoices, and expected recovery', () => {
    render(<IntelligenceDashboard dashboardData={SAMPLE_DASHBOARD} />);

    expect(screen.getByText('Portfolio Risk Score')).toBeInTheDocument();
    expect(screen.getByText('58')).toBeInTheDocument();
    expect(screen.getByText('Critical Risk Invoices')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Expected Weekly Recovery')).toBeInTheDocument();
    expect(screen.getByText(/2,50,000/)).toBeInTheDocument();

    // High risk table item
    expect(screen.getByText('INV-2026-0042')).toBeInTheDocument();
  });

  it('UI-2: CashRecoveryCopilot displays suggested queries and handles inquiry', async () => {
    const handleInquire = vi.fn().mockResolvedValue({
      data: {
        conversationId: 'c-1',
        reply: 'Based on your authorized records, expected recovery is ₹2,50,000.',
        groundedData: {}
      }
    });

    render(<CashRecoveryCopilot onInquire={handleInquire} />);

    expect(screen.getByText('Cash Recovery Copilot')).toBeInTheDocument();
    expect(screen.getByText('Show top 5 overdue invoices by risk score')).toBeInTheDocument();

    const quickBtn = screen.getByText('Show top 5 overdue invoices by risk score');
    fireEvent.click(quickBtn);

    expect(handleInquire).toHaveBeenCalledWith('Show top 5 overdue invoices by risk score', null);
  });

  it('UI-3: InvoiceRiskTable renders risk scores and opens explainable factors modal', () => {
    render(<InvoiceRiskTable assessments={SAMPLE_ASSESSMENTS} />);

    expect(screen.getByText('INV-2026-0042')).toBeInTheDocument();
    expect(screen.getByText('82 (Critical)')).toBeInTheDocument();

    const factorBtn = screen.getByText('Factors');
    fireEvent.click(factorBtn);

    expect(screen.getByText(/Explainable Risk Breakdown/)).toBeInTheDocument();
    expect(screen.getByText('65 days overdue')).toBeInTheDocument();
  });

  it('UI-4: CashRecoveryForecastView renders 3-tier ranges and enforces promise accounting invariant', () => {
    render(<CashRecoveryForecastView forecast={SAMPLE_FORECAST} />);

    expect(screen.getByText('Conservative Forecast (95% CI)')).toBeInTheDocument();
    expect(screen.getByText(/1,80,000/)).toBeInTheDocument();
    expect(screen.getByText('Expected Weekly Realization')).toBeInTheDocument();
    expect(screen.getByText(/2,50,000/)).toBeInTheDocument();

    // Promise non-cash invariant
    expect(screen.getByText('Pending Payment Commitments (Promises-to-Pay)')).toBeInTheDocument();
    expect(screen.getByText(/A promise is never booked as cash received/)).toBeInTheDocument();
  });

  it('UI-5: WhatIfSimulator runs in-memory simulation and displays liquidity impact', async () => {
    const handleSimulate = vi.fn().mockResolvedValue({
      data: {
        baselineExpected: '250000.00',
        totalProjectedRecovery: '290000.00',
        netDeltaAmount: '40000.00',
        liquidityImpact: 'POSITIVE',
        notes: 'Simulation executed purely in memory without mutating invoice, payment or ledger records.'
      }
    });

    render(<WhatIfSimulator onSimulate={handleSimulate} />);

    expect(screen.getByText('What-If Cash Flow Scenario Simulator')).toBeInTheDocument();

    const runBtn = screen.getByText('Run Simulation');
    fireEvent.click(runBtn);

    expect(handleSimulate).toHaveBeenCalled();
  });

  it('UI-6: RecommendationsView displays actionable advice with Indian entity and handles accept', () => {
    const handleAction = vi.fn();

    render(<RecommendationsView recommendations={SAMPLE_RECOMMENDATIONS} onAction={handleAction} />);

    expect(screen.getByText(/Demo Cauvery Components/)).toBeInTheDocument();
    expect(screen.getByText(/Kavya Hegde/)).toBeInTheDocument();

    const acceptBtn = screen.getByText('Accept & Apply');
    fireEvent.click(acceptBtn);

    expect(handleAction).toHaveBeenCalledWith('rec-1', 'accepted');
  });
});
