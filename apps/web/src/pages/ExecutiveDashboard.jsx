import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Package, FileText, CreditCard, TrendingUp, AlertTriangle, RefreshCw, ArrowUpRight, BarChart3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function ExecutiveDashboard() {
  const { token, activeOrgId, organizations, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState({
    customersCount: 0,
    productsCount: 0,
    invoicesCount: 0,
    totalReceivables: 0,
    outstandingAmount: 0,
    collectedAmount: 0
  });

  const activeOrg = organizations.find((o) => o.id === activeOrgId);

  const loadDashboard = async () => {
    if (!token || !activeOrgId) return;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}`, 'x-organization-id': activeOrgId };
      const [custRes, prodRes, invRes] = await Promise.all([
        fetch(`${API_BASE}/customers?limit=100`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API_BASE}/products?limit=100`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API_BASE}/invoices?limit=100`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      const invoices = invRes?.data?.invoices || invRes?.data || [];
      const invList = Array.isArray(invoices) ? invoices : [];
      const totalRec = invList.reduce((acc, inv) => acc + Number(inv.grand_total || 0), 0);
      const outAmt = invList.reduce((acc, inv) => acc + Number(inv.balance_due || 0), 0);
      const colAmt = invList.reduce((acc, inv) => acc + Number(inv.paid_amount || 0), 0);

      setMetrics({
        customersCount: (custRes?.data?.customers || custRes?.data || []).length || 0,
        productsCount: (prodRes?.data?.products || prodRes?.data || []).length || 0,
        invoicesCount: invList.length,
        totalReceivables: totalRec,
        outstandingAmount: outAmt,
        collectedAmount: colAmt
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [token, activeOrgId]);

  const collectionRate = metrics.totalReceivables > 0
    ? ((metrics.collectedAmount / metrics.totalReceivables) * 100).toFixed(1)
    : '0.0';

  const kpis = [
    { label: 'Total Receivables', value: `₹${metrics.totalReceivables.toLocaleString('en-IN')}`, icon: TrendingUp, note: 'Total billed value' },
    { label: 'Outstanding Amount', value: `₹${metrics.outstandingAmount.toLocaleString('en-IN')}`, icon: AlertTriangle, note: 'Open balance due' },
    { label: 'Payments Collected', value: `₹${metrics.collectedAmount.toLocaleString('en-IN')}`, icon: CreditCard, note: `${collectionRate}% collection rate` },
    { label: 'Active Customers', value: String(metrics.customersCount), icon: Users, note: `${metrics.invoicesCount} total invoices` }
  ];

  const quickActions = [
    { label: 'Add Customer', to: '/customers', icon: Users },
    { label: 'Add Product', to: '/products', icon: Package },
    { label: 'Create Invoice', to: '/invoices', icon: FileText },
    { label: 'Record Payment', to: '/payments', icon: CreditCard },
    { label: 'View Reports', to: '/reports', icon: BarChart3 }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-gold)]">
            {getGreeting()} {activeOrg ? `• ${activeOrg.name}` : ''}
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            Business Overview
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Your financial operations, receivables and cash recovery performance at a glance.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isAuthenticated ? (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-secondary)] text-white px-4 py-2 text-sm font-medium transition-colors"
            >
              Sign In to View Live Data
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">{kpi.label}</span>
                <Icon className="w-4 h-4 text-[var(--accent-gold)]" />
              </div>
              <div className="font-heading text-2xl font-bold text-[var(--text-primary)] tabular-nums mt-2">
                {kpi.value}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{kpi.note}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-heading text-sm font-semibold text-[var(--text-primary)] mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)] transition-colors"
              >
                <Icon className="w-4 h-4 text-[var(--brand-primary)]" />
                <span>{action.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
