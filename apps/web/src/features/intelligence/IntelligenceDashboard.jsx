import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  TrendingUp,
  BrainCircuit,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Sliders,
  ShieldCheck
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Card A — Cash Recovery Copilot (Deep Violet / Royal Purple) */}
        <div className="relative overflow-hidden rounded-2xl border border-[#8B5CF6]/35 bg-gradient-to-r from-[#231147] via-[#341A6D] to-[#4C249C] p-6 shadow-[0_16px_36px_-12px_rgba(91,33,182,0.55)] flex flex-col justify-between">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 200"
            preserveAspectRatio="none"
            className="pointer-events-none select-none absolute inset-0 h-full w-full opacity-25"
          >
            <path
              d="M-20,160 C80,90 190,190 310,110 C360,75 400,40 430,55 L430,220 L-20,220 Z"
              fill="url(#copilotWaveA)"
            />
            <path
              d="M120,0 C200,70 280,10 420,95 L420,0 Z"
              fill="url(#copilotWaveB)"
            />
            <defs>
              <linearGradient id="copilotWaveA" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="copilotWaveB" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#4C1D95" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>

          <div className="relative z-10 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-md flex items-center justify-center shrink-0 ring-1 ring-white/20">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Cash Recovery Copilot
              </h3>
              <p className="mt-2 text-xs sm:text-[13px] text-[#EDE9FE]/90 leading-relaxed">
                Ask questions grounded directly in your authorized database facts. Inquire about overdue accounts, expected cash flow, debtor promises, or follow-up strategies.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#DDD6FE]/90 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
              <span>RBAC-enforced • Read-only financial operations</span>
            </span>
            <button
              type="button"
              onClick={onOpenCopilot}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#9F7AEA] hover:to-[#7C3AED] text-white shadow-[0_6px_18px_rgba(139,92,246,0.45)] hover:shadow-[0_8px_22px_rgba(139,92,246,0.65)] transition-all shrink-0 cursor-pointer"
            >
              <span>Launch Copilot</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card B — What-If Cash Flow Simulator (Deep Forest / Emerald Teal) */}
        <div className="relative overflow-hidden rounded-2xl border border-[#10B981]/35 bg-gradient-to-r from-[#072C24] via-[#0B4639] to-[#0E6450] p-6 shadow-[0_16px_36px_-12px_rgba(5,150,105,0.5)] flex flex-col justify-between">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 200"
            preserveAspectRatio="none"
            className="pointer-events-none select-none absolute inset-0 h-full w-full opacity-25"
          >
            <path
              d="M-20,165 C90,95 200,190 320,105 C370,70 405,38 430,52 L430,220 L-20,220 Z"
              fill="url(#simWaveA)"
            />
            <path
              d="M110,0 C195,72 285,12 420,92 L420,0 Z"
              fill="url(#simWaveB)"
            />
            <defs>
              <linearGradient id="simWaveA" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#059669" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="simWaveB" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#064E3B" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>

          <div className="relative z-10 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#34D399] to-[#059669] text-white shadow-md flex items-center justify-center shrink-0 ring-1 ring-white/20">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                What-If Cash Flow Simulator
              </h3>
              <p className="mt-2 text-xs sm:text-[13px] text-[#D1FAE5]/90 leading-relaxed">
                Simulate collection adjustments (+10% recovery rate, 15-day delay shifts, promise fulfillment) in real time without mutating any actual invoices or ledger entries.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A7F3D0]/90 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
              <span>Pure memory simulation • Zero ledger impact</span>
            </span>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#34D399] hover:to-[#10B981] text-white shadow-[0_6px_18px_rgba(16,185,129,0.4)] hover:shadow-[0_8px_22px_rgba(16,185,129,0.6)] transition-all shrink-0 cursor-pointer"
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
