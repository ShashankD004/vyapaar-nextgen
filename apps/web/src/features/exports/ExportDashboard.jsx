import React from 'react';
import { FileSpreadsheet, CheckCircle2, Loader2, AlertTriangle, HardDrive } from 'lucide-react';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ExportDashboard({ stats }) {
  if (!stats) return null;

  const cards = [
    {
      label: 'Total Exports',
      value: stats.totalExports ?? 0,
      sub: `${stats.cancelledCount ?? 0} cancelled • ${stats.expiredCount ?? 0} expired`,
      icon: FileSpreadsheet,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20'
    },
    {
      label: 'Completed',
      value: stats.completedCount ?? 0,
      sub: 'Ready for authorized download',
      icon: CheckCircle2,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    },
    {
      label: 'In Progress',
      value: (stats.queuedCount ?? 0) + (stats.processingCount ?? 0),
      sub: `${stats.queuedCount ?? 0} queued • ${stats.processingCount ?? 0} processing`,
      icon: Loader2,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    },
    {
      label: 'Failed Jobs',
      value: stats.failedCount ?? 0,
      sub: 'Permission or source errors',
      icon: AlertTriangle,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20'
    },
    {
      label: 'Storage Used',
      value: formatBytes(stats.totalStorageBytes ?? 0),
      sub: 'Private tenant-isolated storage',
      icon: HardDrive,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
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
            <div className={`p-2 rounded-lg border ${card.accent}`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
