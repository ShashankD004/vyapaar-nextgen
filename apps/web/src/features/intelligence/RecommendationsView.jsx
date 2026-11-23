import React from 'react';
import { Sparkles, Check, X, Clock, AlertTriangle } from 'lucide-react';

export function RecommendationsView({ recommendations = [], onAction }) {
  if (recommendations.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-xs">
        No pending recovery recommendations. Your collections and risk pipeline are well balanced.
      </div>
    );
  }

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'critical':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">Critical</span>;
      case 'high':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">High</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">Medium</span>;
    }
  };

  return (
    <div className="space-y-4">
      {recommendations.map((rec) => (
        <div key={rec.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-white">{rec.title}</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-slate-400 text-[11px] uppercase">{rec.recommendation_type}</span>
              {getPriorityBadge(rec.priority)}
            </div>
          </div>

          <div className="p-3 bg-slate-800/40 rounded-lg border border-slate-700/50 space-y-1.5">
            <div>
              <span className="font-semibold text-slate-300">Rationale: </span>
              <span className="text-slate-400">{rec.rationale}</span>
            </div>
            <div>
              <span className="font-semibold text-sky-400">Suggested Action: </span>
              <span className="text-slate-200">{rec.suggested_action}</span>
            </div>
          </div>

          {rec.status === 'pending' && onAction && (
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => onAction(rec.id, 'dismissed')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Dismiss</span>
              </button>
              <button
                onClick={() => onAction(rec.id, 'deferred')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center gap-1.5"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Defer</span>
              </button>
              <button
                onClick={() => onAction(rec.id, 'accepted')}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accept & Apply</span>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
