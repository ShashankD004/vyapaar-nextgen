import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SubscriptionsPage } from '../SubscriptionsPage.jsx';
import * as api from '../../../services/api.js';

vi.mock('../../../services/api.js', async () => {
  const actual = await vi.importActual('../../../services/api.js');
  return {
    ...actual,
    fetchSubscriptionPlans: vi.fn(),
    fetchCurrentSubscription: vi.fn(),
    fetchSubscriptionEntitlements: vi.fn(),
    fetchSubscriptionUsage: vi.fn(),
    fetchSubscriptionBillingHistory: vi.fn(),
    upgradeSubscription: vi.fn()
  };
});

describe('Module 22 — Subscriptions UI', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchSubscriptionPlans.mockResolvedValue({
      data: [
        {
          planCode: 'starter',
          name: 'Starter',
          description: 'Starter plan for Mysuru Electrical Traders',
          currency: 'INR',
          basePrice: '1999.00',
          billingInterval: 'monthly',
          trialDays: 14,
          features: { max_users: { enabled: true, limitValue: 5 } }
        },
        {
          planCode: 'professional',
          name: 'Professional',
          description: 'Copilot & Workflows for Namma Industrial Supplies',
          currency: 'INR',
          basePrice: '9999.00',
          billingInterval: 'monthly',
          trialDays: 14,
          features: { copilot: { enabled: true, limitValue: 1 } }
        }
      ]
    });
    api.fetchCurrentSubscription.mockResolvedValue({
      data: {
        id: 'sub-ka-1',
        planCode: 'starter',
        status: 'ACTIVE',
        billingInterval: 'monthly',
        currency: 'INR',
        totalAmount: '2358.82',
        paymentStatus: 'PAID',
        currentPeriodEnd: '2026-12-27T00:00:00Z'
      }
    });
    api.fetchSubscriptionEntitlements.mockResolvedValue({
      data: [{ featureCode: 'storage_bytes', enabled: true, limitValue: 104857600, unit: 'bytes' }]
    });
    api.fetchSubscriptionUsage.mockResolvedValue({
      data: [{ featureCode: 'storage_bytes', usedValue: 4096 }]
    });
    api.fetchSubscriptionBillingHistory.mockResolvedValue({
      data: [
        {
          id: 'bill-1',
          billingReference: 'SUB-INV-2026-001',
          planCode: 'starter',
          currency: 'INR',
          baseAmount: '1999.00',
          taxAmount: '359.82',
          totalAmount: '2358.82',
          paymentStatus: 'PAID'
        }
      ]
    });
    api.upgradeSubscription.mockResolvedValue({ data: { id: 'sub-ka-1', planCode: 'professional' } });
  });

  it('renders current subscription, plan comparison, and triggers upgrade', async () => {
    render(<SubscriptionsPage token="tok-sahana" organizationId="org-ka-1" />);

    expect((await screen.findAllByText(/starter plan/i)).length).toBeGreaterThan(0);
    expect(screen.getByText('Professional')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /upgrade/i }));
    await waitFor(() => {
      expect(api.upgradeSubscription).toHaveBeenCalledWith('sub-ka-1', 'professional', 'tok-sahana', 'org-ka-1');
    });
  });

  it('switches to Billing History tab and displays GST invoice record', async () => {
    render(<SubscriptionsPage token="tok-sahana" organizationId="org-ka-1" />);

    expect((await screen.findAllByText(/starter plan/i)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /billing history/i }));

    expect(await screen.findByText('SUB-INV-2026-001')).toBeInTheDocument();
  });
});
