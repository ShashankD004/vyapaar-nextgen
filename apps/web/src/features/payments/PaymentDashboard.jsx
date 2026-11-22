import React from 'react';
import { CreditCard, CheckCircle2, Clock, RotateCcw } from 'lucide-react';

export function PaymentDashboard({ stats }) {
  if (!stats) return null;

  const cards = [
    {
      label: 'Total Collected',
      value: `INR ${stats.totalRecordedAmount ?? '0.00'}`,
      sub: `${stats.paymentCount ?? 0} total payments logged`,
      icon: CreditCard,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20'
    },
    {
      label: 'Allocated to Invoices',
      value: `INR ${stats.totalAllocatedAmount ?? '0.00'}`,
      sub: `${stats.statusCounts?.fully_allocated ?? 0} fully settled payments`,
      icon: CheckCircle2,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    },
    {
      label: 'Unallocated Available',
      value: `INR ${stats.totalUnallocatedAmount ?? '0.00'}`,
      sub: `${stats.statusCounts?.unallocated ?? 0} unallocated • ${stats.statusCounts?.partially_allocated ?? 0} partial`,
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    },
    {
      label: 'Reversals / Dishonored',
      value: `${stats.statusCounts?.reversed ?? 0}`,
      sub: 'Dishonored or reversed payments',
      icon: RotateCcw,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex items-start justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-400">{card.label}</p>
              <p className="text-xl font-bold text-white mt-1 tabular-nums">{card.value}</p>
              <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
            </div>
            <div className={`p-2.5 rounded-lg border ${card.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
