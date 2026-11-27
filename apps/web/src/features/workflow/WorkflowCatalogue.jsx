import React from 'react';
import { Play, Plus } from 'lucide-react';

export function WorkflowCatalogue({ definitions = [], onStartWorkflow, onOpenBuilder }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Workflow Definitions ({definitions.length})</h3>
        <button
          type="button"
          onClick={onOpenBuilder}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Workflow Version</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {definitions.map((def) => (
          <div
            key={def.id}
            className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-slate-800 text-sky-400 border border-slate-700">
                  {def.domain}
                </span>
                <span className="text-[11px] font-mono text-slate-400">v{def.version}</span>
              </div>
              <h4 className="text-sm font-semibold text-white">{def.name}</h4>
              <p className="text-xs text-slate-400 mt-1">{def.description}</p>
              <div className="text-[11px] text-slate-500 mt-2">
                Steps: {Array.isArray(def.steps) ? def.steps.length : 0} &bull;{' '}
                {def.isActive ? 'Active' : 'Archived'}
              </div>
            </div>

            {def.isActive && (
              <button
                type="button"
                onClick={() => onStartWorkflow?.(def)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-500/40 text-xs text-slate-200 font-medium"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Instance</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
