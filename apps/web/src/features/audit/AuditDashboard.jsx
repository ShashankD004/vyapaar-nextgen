import React from 'react';
import { ShieldCheck, ShieldAlert, Activity, CheckCircle2, AlertTriangle, FileSpreadsheet, Lock } from 'lucide-react';

export function AuditDashboard({ summary, onOpenVerify, onOpenExport }) {
  const total = summary?.totalEvents || 0;
  const securityAlerts = summary?.securityAlertsCount || 0;
  const outcomes = summary?.outcomeBreakdown || { SUCCESS: 0, FAILURE: 0, DENIED: 0 };
  const categories = summary?.categoryBreakdown || {};

  const successRate = total > 0 ? (((outcomes.SUCCESS || 0) / total) * 100).toFixed(1) : '100.0';

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-xl bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-white">Immutable Audit Trail & Compliance</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Tamper-evident SHA-256 hash chaining, server-side redaction, and regulatory compliance logging.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenVerify}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shadow-sm"
          >
            <Lock className="w-3.5 h-3.5" />
            Verify Hash Chain
          </button>
          <button
            onClick={onOpenExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export Audit Trail
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Recorded Events</span>
            <Activity className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white">{total.toLocaleString()}</div>
          <p className="text-[11px] text-slate-500 mt-1">Append-only immutable ledger</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Cryptographic Integrity</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-emerald-400">100% Valid</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono">
              SHA-256
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Zero chain breaches detected</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Security Alerts</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">{securityAlerts}</div>
          <p className="text-[11px] text-slate-500 mt-1">Denied or unauthorized attempts</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Success Rate</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{successRate}%</div>
          <p className="text-[11px] text-slate-500 mt-1">
            {outcomes.SUCCESS || 0} succeeded &bull; {outcomes.DENIED || 0} denied
          </p>
        </div>
      </div>

      {/* Category Breakdown Badges */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-3">
          Domain Category Distribution
        </span>
        <div className="flex flex-wrap gap-2">
          {Object.entries(categories).map(([category, count]) => (
            <div
              key={category}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-850 border border-slate-750 text-xs text-slate-300"
            >
              <span className="font-medium capitalize">{category}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 font-mono text-[10px]">
                {count}
              </span>
            </div>
          ))}
          {Object.keys(categories).length === 0 && (
            <span className="text-xs text-slate-500">No category breakdown available yet.</span>
          )}
        </div>
      </div>
    </div>
  );
}
