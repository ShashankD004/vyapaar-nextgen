import React from 'react';
import { AlertCircle, Clock, ShieldAlert, CheckCircle2, TrendingUp, Users, Calendar, ArrowRight } from 'lucide-react';

export function CollectionsDashboard({ dashboardData, onSelectTab }) {
  if (!dashboardData) return null;

  const { kpis = {}, aging = {} } = dashboardData;
  const inrAging = aging.reports?.INR || { buckets: {}, totalOutstanding: '0.00', totalOverdue: '0.00' };

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Total Open Cases</span>
            <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white">{kpis.totalOpenCases || 0}</div>
            <div className="text-xs text-slate-500 mt-1">
              {kpis.unassignedCasesCount || 0} awaiting collector assignment
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Critical Priority Cases</span>
            <span className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <ShieldAlert className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-rose-400">{kpis.criticalCasesCount || 0}</div>
            <div className="text-xs text-slate-500 mt-1">
              +{kpis.highPriorityCasesCount || 0} high priority cases
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Promises Due Today</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Calendar className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-emerald-400">{kpis.promisesDueTodayCount || 0}</div>
            <div className="text-xs text-rose-400 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{kpis.brokenPromisesCount || 0} broken promises</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Active Disputes</span>
            <span className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <Clock className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-amber-400">{kpis.activeDisputesCount || 0}</div>
            <div className="text-xs text-slate-500 mt-1">
              {kpis.overdueTasksCount || 0} overdue collection tasks
            </div>
          </div>
        </div>
      </div>

      {/* Receivables Aging Overview Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">Receivables Aging Portfolio (INR)</h3>
            <p className="text-xs text-slate-400 mt-0.5">Authoritative invoice balances categorized by days past due</p>
          </div>
          <button
            onClick={() => onSelectTab && onSelectTab('aging')}
            className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 transition-colors font-medium"
          >
            <span>View Full Aging Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-lg p-3">
            <div className="text-xs text-slate-400">Not Yet Due</div>
            <div className="text-sm font-bold text-white mt-1">₹{inrAging.buckets?.not_yet_due?.totalAmount || '0.00'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{inrAging.buckets?.not_yet_due?.count || 0} invoices</div>
          </div>
          <div className="bg-slate-800/60 border border-emerald-500/30 rounded-lg p-3">
            <div className="text-xs text-emerald-400">1–30 Days</div>
            <div className="text-sm font-bold text-white mt-1">₹{inrAging.buckets?.['1_30']?.totalAmount || '0.00'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{inrAging.buckets?.['1_30']?.count || 0} invoices</div>
          </div>
          <div className="bg-slate-800/60 border border-amber-500/30 rounded-lg p-3">
            <div className="text-xs text-amber-400">31–60 Days</div>
            <div className="text-sm font-bold text-white mt-1">₹{inrAging.buckets?.['31_60']?.totalAmount || '0.00'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{inrAging.buckets?.['31_60']?.count || 0} invoices</div>
          </div>
          <div className="bg-slate-800/60 border border-orange-500/30 rounded-lg p-3">
            <div className="text-xs text-orange-400">61–90 Days</div>
            <div className="text-sm font-bold text-white mt-1">₹{inrAging.buckets?.['61_90']?.totalAmount || '0.00'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{inrAging.buckets?.['61_90']?.count || 0} invoices</div>
          </div>
          <div className="bg-slate-800/60 border border-rose-500/30 rounded-lg p-3">
            <div className="text-xs text-rose-400">91–120 Days</div>
            <div className="text-sm font-bold text-white mt-1">₹{inrAging.buckets?.['91_120']?.totalAmount || '0.00'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{inrAging.buckets?.['91_120']?.count || 0} invoices</div>
          </div>
          <div className="bg-slate-800/60 border border-rose-700/60 rounded-lg p-3">
            <div className="text-xs text-rose-500 font-semibold">&gt; 120 Days</div>
            <div className="text-sm font-bold text-rose-400 mt-1">₹{inrAging.buckets?.over_120?.totalAmount || '0.00'}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{inrAging.buckets?.over_120?.count || 0} invoices</div>
          </div>
        </div>
      </div>
    </div>
  );
}
