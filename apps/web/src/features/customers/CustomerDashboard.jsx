import React from 'react';
import { Users, UserCheck, UserX, Archive, Building2, User, CreditCard } from 'lucide-react';

export function CustomerDashboard({ stats, onFilterChange }) {
  if (!stats) return null;

  const cards = [
    {
      title: 'Total Customers',
      value: stats.total || 0,
      icon: Users,
      color: 'sky',
      filter: null
    },
    {
      title: 'Active Accounts',
      value: stats.active || 0,
      icon: UserCheck,
      color: 'emerald',
      filter: 'active'
    },
    {
      title: 'Inactive Accounts',
      value: stats.inactive || 0,
      icon: UserX,
      color: 'amber',
      filter: 'inactive'
    },
    {
      title: 'Archived Accounts',
      value: stats.archived || 0,
      icon: Archive,
      color: 'rose',
      filter: 'archived'
    },
    {
      title: 'B2B Business',
      value: stats.business || 0,
      icon: Building2,
      color: 'indigo',
      typeFilter: 'business'
    },
    {
      title: 'Individual Clients',
      value: stats.individual || 0,
      icon: User,
      color: 'purple',
      typeFilter: 'individual'
    }
  ];

  const colorStyles = {
    sky: 'border-sky-500/30 bg-sky-950/20 text-sky-400',
    emerald: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400',
    amber: 'border-amber-500/30 bg-amber-950/20 text-amber-400',
    rose: 'border-rose-500/30 bg-rose-950/20 text-rose-400',
    indigo: 'border-indigo-500/30 bg-indigo-950/20 text-indigo-400',
    purple: 'border-purple-500/30 bg-purple-950/20 text-purple-400'
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <button
            key={idx}
            onClick={() => {
              if (onFilterChange) {
                if (card.filter !== undefined) onFilterChange({ status: card.filter });
                if (card.typeFilter) onFilterChange({ customer_type: card.typeFilter });
              }
            }}
            className={`p-4 rounded-xl border text-left transition-all hover:scale-[1.02] cursor-pointer ${
              colorStyles[card.color]
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400 truncate">{card.title}</span>
              <Icon className="w-4 h-4 opacity-80" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-white">{card.value}</div>
          </button>
        );
      })}
    </div>
  );
}
