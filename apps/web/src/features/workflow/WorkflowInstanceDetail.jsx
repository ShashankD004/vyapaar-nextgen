import React from 'react';
import { Ban } from 'lucide-react';

export function WorkflowInstanceDetail({ instance, onCancelInstance }) {
  if (!instance) {
    return (
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
        Select a workflow instance to inspect its execution steps, tasks, and audit timeline.
      </div>
    );
  }

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white">{instance.definitionCode}</h3>
            <span className="text-[11px] font-mono text-slate-400">v{instance.definitionVersion}</span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
              {instance.status}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Entity: {instance.entityType} &bull; {instance.entityId}
          </p>
        </div>

        {instance.status === 'running' && (
          <button
            type="button"
            onClick={() => onCancelInstance?.(instance.id)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {instance.errorMessage && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          Failure: {instance.errorMessage}
        </div>
      )}

      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Tasks</h4>
        <div className="space-y-2">
          {(instance.tasks || []).map((t) => (
            <div key={t.id} className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 flex justify-between text-xs">
              <div>
                <span className="font-semibold text-white">{t.stepName}</span>
                <span className="text-slate-500 ml-2">({t.assignedRole || 'Approver'})</span>
              </div>
              <span className="font-mono text-sky-400">{t.status}</span>
            </div>
          ))}
        </div>
      </div>

      {Array.isArray(instance.history) && instance.history.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Audit Timeline</h4>
          <div className="space-y-1.5">
            {instance.history.map((h) => (
              <div key={h.id} className="text-xs text-slate-300 bg-slate-950/50 border border-slate-800/70 rounded px-3 py-2">
                <span className="font-mono text-sky-400 mr-2">{h.eventType}</span>
                <span>{h.summary}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
