import React from 'react';
import { GitBranch, CheckSquare, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function WorkflowDashboard({ summary = {}, onEscalateOverdue }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Running Workflows</span>
            <GitBranch className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white">{summary.runningInstances ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">Total: {summary.totalInstances ?? 0}</div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Pending Approvals</span>
            <CheckSquare className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">{summary.pendingTasks ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">Dual-control enforced</div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Overdue SLA Tasks</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-white">{summary.overdueTasks ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">
            <button
              type="button"
              onClick={onEscalateOverdue}
              className="text-sky-400 hover:underline"
            >
              Run SLA escalation check
            </button>
          </div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Completed Workflows</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">{summary.completedInstances ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">Failed: {summary.failedInstances ?? 0}</div>
        </div>
      </div>
    </div>
  );
}
