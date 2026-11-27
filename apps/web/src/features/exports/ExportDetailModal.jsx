import React from 'react';
import { X, ShieldCheck } from 'lucide-react';

export function ExportDetailModal({ job, onClose }) {
  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">{job.export_name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <p className="text-slate-500">Dataset &amp; Format</p>
              <p className="text-white font-semibold mt-0.5 uppercase">
                {job.export_type} • {job.format}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <p className="text-slate-500">Status &amp; Records</p>
              <p className="text-white font-semibold mt-0.5">
                {job.status} ({job.total_records ?? 0} rows)
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <p className="text-slate-500">SHA-256 Integrity Checksum</p>
            <p className="font-mono text-sky-300 break-all mt-0.5">{job.checksum || 'Pending'}</p>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <p className="text-slate-500">Permitted Columns</p>
            <p className="font-mono text-slate-300 mt-0.5">
              {(job.selected_columns || []).join(', ')}
            </p>
          </div>

          {job.failure_message && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300">
              Failure: {job.failure_message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
