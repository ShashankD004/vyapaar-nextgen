import React from 'react';
import { TrendingUp, ShieldCheck, Clock, AlertCircle } from 'lucide-react';

export function CashRecoveryForecastView({ forecast }) {
  if (!forecast) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-xs">
        No active recovery forecast found.
      </div>
    );
  }

  const currency = forecast.currency || 'INR';

  return (
    <div className="space-y-6">
      {/* 3-Tier Forecast Ranges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Conservative Forecast (95% CI)</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">Floor</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white">
              ₹{Number(forecast.conservative_forecast || 0).toLocaleString('en-IN')}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Low-risk baseline receipts</p>
          </div>
        </div>

        <div className="bg-gradient-to-b from-slate-900 to-emerald-950/20 border border-emerald-500/30 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400">Expected Weekly Realization</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 font-mono">Target</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-emerald-400">
              ₹{Number(forecast.expected_forecast || 0).toLocaleString('en-IN')}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Weighted statistical velocity</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Optimistic Projection</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-sky-500/10 text-sky-400 font-mono">Ceiling</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-sky-400">
              ₹{Number(forecast.optimistic_forecast || 0).toLocaleString('en-IN')}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Full commitment realization</p>
          </div>
        </div>
      </div>

      {/* Promises Invariant Notice & Aging Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            Pending Payment Commitments (Promises-to-Pay)
          </h3>
          <div className="p-4 bg-slate-800/40 rounded-lg border border-slate-700/50 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400">Active Commitments Due</span>
              <div className="text-xl font-bold text-amber-400">
                ₹{Number(forecast.promised_amount || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <span className="text-xs font-mono px-2 py-1 bg-amber-500/10 text-amber-400 rounded">
              Separate Dimension
            </span>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-300 text-xs flex gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Accounting Invariant:</strong> A promise is never booked as cash received. Promises are tracked independently until verified by authoritative payment settlement.
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            Forecast Integrity & Health Metrics
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-800">
              <span className="text-slate-400">Confidence Score:</span>
              <span className="font-mono font-bold text-white">{forecast.confidence_score}%</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800">
              <span className="text-slate-400">Currency Scope:</span>
              <span className="font-mono text-white">{currency} (Strict Isolation)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800">
              <span className="text-slate-400">Forecast Horizon:</span>
              <span className="font-mono text-white capitalize">{forecast.forecast_period}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Portfolio Health:</span>
              <span className="font-mono text-emerald-400 font-bold">
                {forecast.factors?.portfolioAgingHealth || 'Healthy'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
