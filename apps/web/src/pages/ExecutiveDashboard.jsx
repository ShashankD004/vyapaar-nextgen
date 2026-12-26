import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Package,
  FileText,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Plus,
  ChevronRight,
  BrainCircuit,
  ArrowUpRight,
  Building2,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

const formatINR = (amount) => {
  if (!amount) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

const STATUS_BADGE = {
  paid: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  partially_paid: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  issued: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]',
  overdue: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  draft: 'bg-[#F3F2EE] text-[#4B5563] border-[#E5E4DF]',
  voided: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]'
};

export function ExecutiveDashboard() {
  const { token, activeOrgId, organizations, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [customersCount, setCustomersCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('All');

  const activeOrg = organizations.find((o) => o.id === activeOrgId);
  const orgLabel = activeOrg?.name || 'Vyapaar NextGEN';

  const loadDashboard = async () => {
    if (!token || !activeOrgId) return;
    setLoading(true);
    setApiError('');
    try {
      const headers = { Authorization: `Bearer ${token}`, 'x-organization-id': activeOrgId };
      const [custRes, invRes] = await Promise.all([
        fetch(`${API_BASE}/customers?limit=100`, { headers }),
        fetch(`${API_BASE}/invoices?limit=100`, { headers })
      ]);
      if (!custRes.ok || !invRes.ok) {
        const errBody = await (!custRes.ok ? custRes : invRes).json().catch(() => ({}));
        throw new Error(errBody?.error?.message || `API error (${!custRes.ok ? custRes.status : invRes.status})`);
      }
      const [custJson, invJson] = await Promise.all([custRes.json(), invRes.json()]);
      const custList = custJson?.data?.customers || custJson?.data || [];
      const invList = invJson?.data?.invoices || invJson?.data || [];
      setCustomersCount(Array.isArray(custList) ? custList.length : 0);
      setInvoices(Array.isArray(invList) ? invList : []);
    } catch (err) {
      setApiError(err.message || 'Unable to load dashboard data from API Gateway');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [token, activeOrgId]);

  const metrics = useMemo(() => {
    const activeInvoices = invoices.filter((i) => i.status !== 'draft' && i.status !== 'voided');
    const totalReceivables = activeInvoices.reduce((acc, inv) => acc + Number(inv.grand_total || 0), 0);
    const paymentsCollected = activeInvoices.reduce((acc, inv) => acc + Number(inv.paid_amount || 0), 0);
    const outstandingAmount = activeInvoices.reduce((acc, inv) => acc + Number(inv.balance_due || 0), 0);
    const rate = totalReceivables > 0 ? ((paymentsCollected / totalReceivables) * 100).toFixed(1) : '0.0';
    return {
      totalReceivables,
      outstandingAmount,
      paymentsCollected,
      collectionRate: `${rate}%`,
      collectionRateNum: totalReceivables > 0 ? Math.min(100, (paymentsCollected / totalReceivables) * 100) : 0,
      activeCustomers: customersCount,
      totalInvoices: invoices.length
    };
  }, [invoices, customersCount]);

  const statusBreakdown = useMemo(() => {
    const counts = { paid: 0, partially_paid: 0, issued: 0, draft: 0, voided: 0 };
    for (const inv of invoices) {
      const s = String(inv.status || '').toLowerCase();
      if (s in counts) counts[s] += 1;
    }
    const total = invoices.length || 1;
    return [
      { key: 'paid', label: 'Paid', count: counts.paid, pct: Math.round((counts.paid / total) * 100), bar: 'bg-[#0D5C46]' },
      { key: 'partially_paid', label: 'Partially Paid', count: counts.partially_paid, pct: Math.round((counts.partially_paid / total) * 100), bar: 'bg-[#D97706]' },
      { key: 'issued', label: 'Issued / Open', count: counts.issued, pct: Math.round((counts.issued / total) * 100), bar: 'bg-[#0369A1]' },
      { key: 'draft', label: 'Draft', count: counts.draft, pct: Math.round((counts.draft / total) * 100), bar: 'bg-[#9CA3AF]' }
    ];
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    return invoices
      .filter((inv) => {
        if (statusFilter === 'All') return true;
        return String(inv.status || '').toLowerCase() === statusFilter.toLowerCase();
      })
      .slice(0, 8);
  }, [invoices, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E5E4DF]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0D5C46]">
            <Building2 className="w-3.5 h-3.5" />
            <span>{orgLabel}</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
            Executive Financial Overview
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Real-time receivables, collections velocity, and billing activity from your organization ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isAuthenticated ? (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D5C46] hover:bg-[#094534] text-white text-xs font-semibold shadow-xs"
            >
              Sign In to Workspace
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={loadDashboard}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E4DF] bg-white hover:bg-[#FAF9F6] text-xs font-semibold text-[#374151] transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0D5C46]' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/payments')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E4DF] bg-white hover:bg-[#FAF9F6] text-xs font-semibold text-[#111827] transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5 text-[#0D5C46]" />
                <span>Record Payment</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/invoices')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D5C46] hover:bg-[#094534] text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Invoice</span>
              </button>
            </>
          )}
        </div>
      </div>

      {apiError && (
        <div role="alert" className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 flex items-center gap-3 text-xs font-medium text-[#9F1239]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E5E4DF] bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Total Receivables
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E8F3EF] text-[#0D5C46] text-[11px] font-semibold">
              <TrendingUp className="w-3 h-3" />
              {metrics.collectionRate} collected
            </span>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-heading font-extrabold tabular-nums text-[#111827]">
            {formatINR(metrics.totalReceivables)}
          </div>
          <div className="mt-4">
            <div className="w-full h-1.5 rounded-full bg-[#EFECE6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D5C46] transition-all duration-500"
                style={{ width: `${metrics.collectionRateNum}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E4DF] bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Outstanding Balance
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] text-[11px] font-semibold border border-[#FDE68A]">
              Open AR
            </span>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-heading font-extrabold tabular-nums text-[#B45309]">
            {formatINR(metrics.outstandingAmount)}
          </div>
          <div className="mt-4 text-xs text-[#6B7280]">
            Pending settlement across issued invoices
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E4DF] bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Payments Collected
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#047857]" />
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-heading font-extrabold tabular-nums text-[#047857]">
            {formatINR(metrics.paymentsCollected)}
          </div>
          <div className="mt-4 text-xs text-[#6B7280]">
            Allocated against customer invoices
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E4DF] bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Active Customers
            </span>
            <Users className="w-4 h-4 text-[#0D5C46]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-heading font-extrabold tabular-nums text-[#111827]">
              {metrics.activeCustomers}
            </span>
            <span className="text-xs font-medium text-[#6B7280]">
              &bull; {metrics.totalInvoices} invoices
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <Link to="/customers" className="font-semibold text-[#0D5C46] hover:underline inline-flex items-center gap-1">
              <span>View directory</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Analytics & Quick Actions Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Invoice Lifecycle Distribution */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E4DF] bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-heading text-base font-bold text-[#111827]">
                Invoice Lifecycle Distribution
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Live breakdown across {metrics.totalInvoices} organization invoices
              </p>
            </div>
            <Link
              to="/invoices"
              className="text-xs font-semibold text-[#0D5C46] hover:underline inline-flex items-center gap-1"
            >
              <span>Manage Invoices</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {statusBreakdown.map((row) => (
              <div key={row.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#374151]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[#111827] font-semibold">
                    {row.count} <span className="text-[#6B7280] font-normal">({row.pct}%)</span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F3F2EE] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.bar} transition-all duration-500`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Operational Workflows */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E5E4DF] bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-[#111827] mb-1">
              Operational Shortcuts
            </h2>
            <p className="text-xs text-[#6B7280] mb-4">
              Jump directly to core financial and recovery workflows.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {[
                { to: '/customers', icon: Users, label: 'Customer Registry', sub: `${metrics.activeCustomers} active accounts` },
                { to: '/products', icon: Package, label: 'Products & Services', sub: 'SKUs, HSN/SAC & GST rates' },
                { to: '/collections', icon: AlertTriangle, label: 'Collections Workspace', sub: 'Overdue ageing & promises' },
                { to: '/intelligence', icon: BrainCircuit, label: 'Cash Recovery Copilot', sub: 'Prioritized recovery actions' }
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center justify-between p-3 rounded-xl border border-[#E5E4DF] bg-[#FAF9F6] hover:bg-[#E8F3EF]/60 hover:border-[#0D5C46]/30 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#E5E4DF] flex items-center justify-center text-[#0D5C46] shrink-0">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#111827] truncate">{item.label}</div>
                      <div className="text-[11px] text-[#6B7280] truncate">{item.sub}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-[#0D5C46] shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Invoices Ledger */}
      <div className="rounded-2xl border border-[#E5E4DF] bg-white shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0D5C46]" />
            <h2 className="font-heading text-base font-bold text-[#111827]">Recent Invoices</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'paid', 'partially_paid', 'issued', 'draft'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[#0D5C46] text-white'
                    : 'bg-[#F3F2EE] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E4DF] bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#6B7280]">
                <th className="py-3 px-5 font-semibold">Invoice #</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Due Date</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
                <th className="py-3 px-5 font-semibold text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E4DF] text-xs">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#6B7280]">
                    {loading ? 'Loading organization invoices...' : 'No invoices found for the selected filter.'}
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const st = String(inv.status || 'draft').toLowerCase();
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => navigate(`/invoices/${inv.id}`)}
                      className="hover:bg-[#FAF9F6] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono font-semibold text-[#111827]">
                        {inv.invoice_number || inv.draft_reference || 'DRAFT'}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#374151]">
                        {inv.customer_name || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#6B7280]">
                        {inv.due_date || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${STATUS_BADGE[st] || STATUS_BADGE.draft}`}>
                          {st.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#111827]">
                        {formatINR(inv.grand_total)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-[#B45309]">
                        {formatINR(inv.balance_due)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="md:hidden divide-y divide-[#E5E4DF]">
          {filteredInvoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280]">
              {loading ? 'Loading organization invoices...' : 'No invoices found for the selected filter.'}
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const st = String(inv.status || 'draft').toLowerCase();
              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                  className="w-full text-left p-4 hover:bg-[#FAF9F6] transition-colors flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#111827]">
                      {inv.invoice_number || inv.draft_reference || 'DRAFT'}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border capitalize ${STATUS_BADGE[st] || STATUS_BADGE.draft}`}>
                      {st.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#374151] truncate">
                    {inv.customer_name || '—'}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-1">
                    <span>Due: {inv.due_date || '—'}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#111827]">
                      {formatINR(inv.grand_total)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
