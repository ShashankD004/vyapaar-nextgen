import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';

export function MyTasksPanel({ tasks = [], onReviewTask }) {
  if (tasks.length === 0) {
    return (
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
        No pending approval tasks assigned to you right now.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">{task.stepName}</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded border ${
                  task.status === 'escalated'
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                }`}
              >
                {task.status}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Workflow: {task.instance?.definitionCode || 'workflow'} &bull; Entity:{' '}
              {task.instance?.entityType}:{task.instance?.entityId} &bull; Role:{' '}
              {task.assignedRole || 'Any authorized approver'}
            </p>
            {task.dueAt && (
              <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1">
                <Clock className="w-3 h-3" />
                <span>Due: {new Date(task.dueAt).toLocaleString()}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onReviewTask?.(task)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Review &amp; Decide</span>
          </button>
        </div>
      ))}
    </div>
  );
}
