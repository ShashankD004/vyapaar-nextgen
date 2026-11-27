import React, { useState } from 'react';
import { X, Check, XCircle, RotateCcw } from 'lucide-react';

export function ApprovalDetailModal({ task, isOpen, onClose, onApprove, onReject, onRequestChanges, isSubmitting }) {
  const [comment, setComment] = useState('');

  if (!isOpen || !task) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[11px] font-mono text-sky-400">{task.stepKey}</span>
            <h3 className="text-lg font-bold text-white">{task.stepName}</h3>
            <p className="text-xs text-slate-400 mt-1">
              {task.instance?.definitionCode} &bull; {task.instance?.entityType}: {task.instance?.entityId}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close approval modal" className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {task.instance?.contextPayload && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300">
            {Object.entries(task.instance.contextPayload).map(([k, v]) => (
              <div key={k} className="flex justify-between py-0.5">
                <span className="text-slate-500">{k}:</span>
                <span>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="block text-xs text-slate-300 mb-1" htmlFor="approval-comment">
            Decision Comment / Audit Note
          </label>
          <textarea
            id="approval-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Enter approval or rejection rationale..."
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onRequestChanges?.(task.id, comment)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Request Changes</span>
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onReject?.(task.id, comment)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reject</span>
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onApprove?.(task.id, comment)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Approve</span>
          </button>
        </div>
      </div>
    </div>
  );
}
