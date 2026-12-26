import React, { useState, useEffect, useCallback } from 'react';
import { CreditCard, RefreshCw, AlertCircle } from 'lucide-react';
import {
  fetchSubscriptionPlans,
  fetchCurrentSubscription,
  fetchSubscriptionEntitlements,
  fetchSubscriptionUsage,
  fetchSubscriptionBillingHistory,
  createSubscription,
  upgradeSubscription,
  downgradeSubscription,
  cancelSubscription,
  reactivateSubscription
} from '../../services/api.js';
import { SubscriptionDashboard } from './SubscriptionDashboard.jsx';
import { PlanComparisonGrid } from './PlanComparisonGrid.jsx';
import { UsageLimitsPanel } from './UsageLimitsPanel.jsx';
import { BillingHistoryTable } from './BillingHistoryTable.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function SubscriptionsPage({ token: propToken = '', organizationId: propOrgId = '' } = {}) {
  const { token: authToken, activeOrgId } = useAuth();
  const token = propToken || authToken || '';
  const organizationId = propOrgId || activeOrgId || '';
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [entitlements, setEntitlements] = useState([]);
  const [usage, setUsage] = useState([]);
  const [billing, setBilling] = useState([]);
  const [activeTab, setActiveTab] = useState('plans');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [plansRes, subRes, entRes, usageRes, billRes] = await Promise.all([
        fetchSubscriptionPlans(token, organizationId),
        fetchCurrentSubscription(token, organizationId),
        fetchSubscriptionEntitlements(token, organizationId),
        fetchSubscriptionUsage(token, organizationId),
        fetchSubscriptionBillingHistory(token, organizationId)
      ]);
      setPlans(plansRes?.data || []);
      setSubscription(subRes?.data || null);
      setEntitlements(entRes?.data || []);
      setUsage(usageRes?.data || []);
      setBilling(billRes?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load subscription workspace');
    } finally {
      setIsLoading(false);
    }
  }, [token, organizationId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <CreditCard className="w-4 h-4" />
            <span>Module 22 &mdash; Subscriptions Service</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">SaaS Plans, Entitlements &amp; Billing</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage organization subscription lifecycle, feature entitlements, storage quotas, and GST billing history.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <SubscriptionDashboard
        subscription={subscription}
        onCancel={async (id) => {
          await cancelSubscription(id, false, token, organizationId);
          await loadData();
        }}
        onReactivate={async (id) => {
          await reactivateSubscription(id, token, organizationId);
          await loadData();
        }}
      />

      <div className="flex gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'plans', label: `Plans (${plans.length})` },
          { id: 'usage', label: `Usage & Entitlements (${entitlements.length})` },
          { id: 'billing', label: `Billing History (${billing.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'plans' && (
        <PlanComparisonGrid
          plans={plans}
          currentPlanCode={subscription?.planCode || ''}
          onSubscribe={async (planCode, startTrial) => {
            await createSubscription({ planCode, startTrial }, token, organizationId);
            await loadData();
          }}
          onUpgrade={async (planCode) => {
            if (!subscription) return;
            await upgradeSubscription(subscription.id, planCode, token, organizationId);
            await loadData();
          }}
          onDowngrade={async (planCode) => {
            if (!subscription) return;
            await downgradeSubscription(subscription.id, planCode, token, organizationId);
            await loadData();
          }}
        />
      )}

      {activeTab === 'usage' && <UsageLimitsPanel entitlements={entitlements} usage={usage} />}
      {activeTab === 'billing' && <BillingHistoryTable records={billing} />}
    </div>
  );
}
