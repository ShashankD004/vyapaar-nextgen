import React from 'react';
import { HardDrive, Files, ShieldAlert, CheckCircle2 } from 'lucide-react';

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileDashboard({ summary = {} }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
          <span>Stored Files</span>
          <Files className="w-4 h-4 text-sky-400" />
        </div>
        <div className="text-2xl font-bold text-white">{summary.totalFiles ?? 0}</div>
        <div className="text-xs text-slate-500 mt-1">Available: {summary.availableFiles ?? 0}</div>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
          <span>Storage Usage</span>
          <HardDrive className="w-4 h-4 text-indigo-400" />
        </div>
        <div className="text-2xl font-bold text-white">{formatBytes(summary.usedBytes)}</div>
        <div className="text-xs text-slate-500 mt-1">
          Quota: {summary.unlimited ? 'Unlimited' : formatBytes(summary.quotaBytes)}
        </div>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
          <span>Pending Validation</span>
          <CheckCircle2 className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-2xl font-bold text-white">{summary.pendingFiles ?? 0}</div>
        <div className="text-xs text-slate-500 mt-1">Rejected: {summary.rejectedFiles ?? 0}</div>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
          <span>Quarantined Files</span>
          <ShieldAlert className="w-4 h-4 text-rose-400" />
        </div>
        <div className="text-2xl font-bold text-white">{summary.quarantinedFiles ?? 0}</div>
        <div className="text-xs text-slate-500 mt-1">Blocked from download</div>
      </div>
    </div>
  );
}
