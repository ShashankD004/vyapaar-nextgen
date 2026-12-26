import React from 'react';
import { Users, UserCheck, UserX, IndianRupee, AlertTriangle, UserPlus } from 'lucide-react';
import { formatPaiseINR } from './customerLedger.js';

export function CustomerDashboard({ stats, onFilterChange }) {
  if (!stats) return null;

  const cards = [
    {
      title: 'Total Customers',
      value: stats.total || 0,
      icon: Users,
      color: 'emerald',
      onClick: () => onFilterChange?.({ status: undefined, balanceFilter: undefined, page: 1 })
    },
    {
      title: 'Active Customers',
      value: stats.active || 0,
      icon: UserCheck,
      color: 'teal',
      onClick: () => onFilterChange?.({ status: 'active', balanceFilter: undefined, page: 1 })
    },
    {
      title: 'Inactive Customers',
      value: stats.inactive || 0,
      icon: UserX,
      color: 'amber',
      onClick: () => onFilterChange?.({ status: 'inactive', balanceFilter: undefined, page: 1 })
    },
    {
      title: 'With Outstanding',
      value: stats.withOutstandingCount || 0,
      sub: formatPaiseINR(stats.totalOutstandingPaise ?? 0n),
      icon: IndianRupee,
      color: 'sky',
      onClick: () => onFilterChange?.({ status: undefined, balanceFilter: 'outstanding', page: 1 })
    },
    {
      title: 'With Overdue',
      value: stats.withOverdueCount || 0,
      sub: formatPaiseINR(stats.totalOverduePaise ?? 0n),
      icon: AlertTriangle,
      color: 'rose',
      onClick: () => onFilterChange?.({ status: undefined, balanceFilter: 'overdue', page: 1 })
    },
    {
      title: 'Recently Added',
      value: stats.recent || 0,
      icon: UserPlus,
      color: 'emerald',
      onClick: () => onFilterChange?.({ status: undefined, balanceFilter: 'recent', page: 1 })
    }
  ];

  const iconStyles = {
    sky: 'bg-[#EFF6FF] text-[#0369A1] border-[#BFDBFE]',
    emerald: 'bg-[#ECFDF5] text-[#0D5C46] border-[#A7F3D0]',
    teal: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    amber: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    rose: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]'
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <button
            key={idx}
            type="button"
            onClick={card.onClick}
            className="p-4 rounded-2xl border border-[#E4E2DC] bg-white shadow-xs text-left transition-all hover:border-[#0D5C46]/40 hover:shadow-sm cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563] truncate">
                {card.title}
              </span>
              <span className={`p-1.5 rounded-lg border shrink-0 ${iconStyles[card.color]}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-heading font-extrabold tracking-tight tabular-nums text-[#111827] truncate">
              {card.value}
            </div>
            {card.sub && (
              <div className="mt-1 text-[11px] font-semibold text-[#4B5563] tabular-nums truncate">
                {card.sub}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
