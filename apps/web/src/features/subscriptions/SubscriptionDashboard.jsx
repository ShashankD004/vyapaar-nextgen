import React from 'react';
import { CreditCard, Calendar, ShieldCheck, Ban, RotateCcw } from 'lucide-react';

export function SubscriptionDashboard({ subscription, onCancel, onReactivate }) {
  if (!subscription) {
    return (
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6 text-xs text-slate-400">
        No active organization subscription found. Choose a plan below to subscribe or start a trial.
      </div>
    );
  }

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-white uppercase">{subscription.planCode} Plan</span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            {subscription.status}
          </span>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-slate-400 mt-1">
          <span className="inline-flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5 text-sky-400" />
            {subscription.totalAmount} {subscription.currency} / {subscription.billingInterval}
          </span>
          {subscription.currentPeriodEnd && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              Period Ends: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Payment: {subscription.paymentStatus}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {subscription.cancelAtPeriodEnd ? (
          <button
            type="button"
            onClick={() => onReactivate?.(subscription.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reactivate</span>
          </button>
        ) : (
          subscription.status !== 'CANCELLED' && (
            <button
              type="button"
              onClick={() => onCancel?.(subscription.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Cancel at Period End</span>
            </button>
          )
        )}
      </div>
    </div>
  );
}
