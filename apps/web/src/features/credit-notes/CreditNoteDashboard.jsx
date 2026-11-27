import React from 'react';
import { FileMinus2, Clock, CheckCircle2, FileCheck2, IndianRupee } from 'lucide-react';

export function CreditNoteDashboard({ stats }) {
  if (!stats) return null;

  const cards = [
    {
      label: 'Total Credit Notes',
      value: stats.totalCreditNotes ?? 0,
      sub: `${stats.draftCount ?? 0} drafts • ${stats.voidedCount ?? 0} voided`,
      icon: FileMinus2,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20'
    },
    {
      label: 'Pending Approvals',
      value: stats.pendingApprovalCount ?? 0,
      sub: `${stats.approvedCount ?? 0} approved awaiting issuance`,
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    },
    {
      label: 'Issued & Active',
      value: (stats.issuedCount ?? 0) + (stats.partiallyAppliedCount ?? 0),
      sub: `${stats.partiallyAppliedCount ?? 0} partial • ${stats.fullyAppliedCount ?? 0} fully applied`,
      icon: FileCheck2,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    },
    {
      label: 'Total Issued Credit',
      value: `INR ${stats.totalIssuedCreditAmount ?? '0.00'}`,
      sub: `Applied: INR ${stats.totalAppliedCreditAmount ?? '0.00'}`,
      icon: IndianRupee,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
    },
    {
      label: 'Unapplied Credit',
      value: `INR ${stats.totalUnappliedCreditAmount ?? '0.00'}`,
      sub: 'Available for invoice adjustment',
      icon: CheckCircle2,
      accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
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
            <div className={`p-2 rounded-lg border ${card.accent}`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
