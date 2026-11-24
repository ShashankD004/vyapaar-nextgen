import React from 'react';
import { Package, Briefcase, FolderTree, Archive, Boxes } from 'lucide-react';

export function ProductDashboard({ stats }) {
  if (!stats) return null;

  const cards = [
    {
      label: 'Active Catalog Items',
      value: stats.activeProducts ?? 0,
      sub: `${stats.totalProducts ?? 0} total (${stats.archivedProducts ?? 0} archived)`,
      icon: Package,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20'
    },
    {
      label: 'Goods vs Services',
      value: `${stats.goodsCount ?? 0} / ${stats.servicesCount ?? 0}`,
      sub: 'Physical goods / Service offerings',
      icon: Briefcase,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    },
    {
      label: 'Tracked Inventory',
      value: stats.trackedInventoryCount ?? 0,
      sub: `${stats.taxConfiguredCount ?? 0} with GST slabs configured`,
      icon: Boxes,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
    },
    {
      label: 'Active Categories',
      value: stats.activeCategoriesCount ?? 0,
      sub: `${stats.uncategorizedCount ?? 0} uncategorized active items`,
      icon: FolderTree,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    },
    {
      label: 'Archived Items',
      value: stats.archivedProducts ?? 0,
      sub: 'Preserved for historical integrity',
      icon: Archive,
      accent: 'text-slate-300 bg-slate-800 border-slate-700'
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
              <p className="text-2xl font-bold text-white mt-1 tabular-nums">{card.value}</p>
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
