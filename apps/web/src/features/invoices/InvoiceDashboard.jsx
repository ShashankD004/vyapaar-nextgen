import React from 'react';
import { FileText, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function InvoiceDashboard({ stats }) {
  if (!stats) return null;

  const cards = [
    {
      label: 'Total Billed (Issued)',
      value: `INR ${stats.totalBilled ?? '0.00'}`,
      sub: `${stats.issuedCount ?? 0} issued • ${stats.draftCount ?? 0} drafts`,
      icon: FileText,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20'
    },
    {
      label: 'Outstanding Balance',
      value: `INR ${stats.totalOutstanding ?? '0.00'}`,
      sub: `${stats.partiallyPaidCount ?? 0} partially paid invoices`,
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    },
    {
      label: 'Overdue Exposure',
      value: `INR ${stats.totalOverdue ?? '0.00'}`,
      sub: `${stats.overdueCount ?? 0} invoices past due date`,
      icon: AlertTriangle,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20'
    },
    {
      label: 'Settled / Voided',
      value: `${stats.paidCount ?? 0} / ${stats.voidedCount ?? 0}`,
      sub: 'Paid invoices / Voided documents',
      icon: CheckCircle2,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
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
