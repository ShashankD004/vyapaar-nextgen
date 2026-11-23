import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  TrendingUp,
  BrainCircuit,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Sliders
} from 'lucide-react';

export function IntelligenceDashboard({ dashboardData, onOpenCopilot, onOpenSimulator }) {
  const kpis = dashboardData?.kpis || {
    totalAssessedInvoices: 0,
    criticalRiskInvoicesCount: 0,
    highRiskInvoicesCount: 0,
    averagePortfolioRiskScore: 0,
    pendingRecommendationsCount: 0,
    expectedWeeklyRecovery: '0.00',
    promisedWeeklyRecovery: '0.00',
    confidenceScore: 85.0
  };

  const topInvoices = dashboardData?.topRiskInvoices || [];

  return (
    <div className="space-y-6">
      {/* KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Portfolio Risk Score</span>
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
              <BrainCircuit className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{kpis.averagePortfolioRiskScore}</span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Critical Risk Invoices</span>
            <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-400">{kpis.criticalRiskInvoicesCount}</span>
            <span className="text-xs text-slate-400">immediate action</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">High Risk Invoices</span>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400">{kpis.highRiskInvoicesCount}</span>
            <span className="text-xs text-slate-400">elevated delay</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Expected Weekly Recovery</span>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold text-emerald-400">
              ₹{Number(kpis.expectedWeeklyRecovery).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Action Recommendations</span>
            <div className="p-2 bg-sky-500/10 rounded-lg text-sky-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-sky-400">{kpis.pendingRecommendationsCount}</span>
            <span className="text-xs text-slate-400">pending</span>
          </div>
        </div>
      </div>

      {/* Copilot & Simulator Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950/40 border border-indigo-500/20 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
              <MessageSquare className="w-4 h-4" />
              <span>Cash Recovery Copilot</span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Ask questions grounded directly in your authorized database facts. Inquire about overdue accounts, expected cash flow, debtor promises, or follow-up strategies.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-400 font-mono">RBAC-enforced • Read-only financial operations</span>
            <button
              onClick={onOpenCopilot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
            >
              <span>Launch Copilot</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-sky-950/40 border border-sky-500/20 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sky-400 font-semibold text-sm">
              <Sliders className="w-4 h-4" />
              <span>What-If Cash Flow Simulator</span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Simulate collection adjustments (+10% recovery rate, 15-day delay shifts, promise fulfillment) in real time without mutating any actual invoices or ledger entries.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-400 font-mono">Pure memory simulation • Zero ledger impact</span>
            <button
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 transition-colors"
            >
              <span>Open Simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Top High-Risk Invoices */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">Highest Delinquency Risk Receivables</h3>
        {topInvoices.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No high-risk receivables recorded.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {topInvoices.map((inv) => (
              <div key={inv.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-sky-400">{inv.invoice_number || 'INV'}</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">{inv.recommendation_summary}</p>
                </div>
                <div className="flex items-center gap-4 text-right">
                  <div>
                    <div className="font-bold text-white">₹{Number(inv.amount_outstanding).toLocaleString('en-IN')}</div>
                    <div className="text-[11px] text-slate-400">{inv.currency}</div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs font-bold ${
                      inv.risk_band === 'critical'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}
                  >
                    {inv.risk_score} / 100
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
