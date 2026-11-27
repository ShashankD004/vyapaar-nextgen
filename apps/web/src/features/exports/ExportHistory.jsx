import React from 'react';
import { Download, XCircle, Eye, FileSpreadsheet } from 'lucide-react';

const STATUS_BADGES = {
  QUEUED: 'bg-slate-800 text-slate-300 border-slate-700',
  PROCESSING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  COMPLETED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  FAILED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  CANCELLED: 'bg-slate-700/60 text-slate-400 border-slate-600',
  EXPIRED: 'bg-rose-900/30 text-rose-300 border-rose-700/40'
};

export function ExportHistory({ jobs = [], loading, onDownload, onCancel, onInspect }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4">Export Name</th>
              <th className="py-3 px-4">Dataset</th>
              <th className="py-3 px-4">Format</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Progress</th>
              <th className="py-3 px-4 text-right">Records</th>
              <th className="py-3 px-4 text-right">Size</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-sm">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-400">
                  Loading export history...
                </td>
              </tr>
            ) : jobs.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                  <p className="font-medium text-slate-300">No export jobs yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Click &ldquo;New Export&rdquo; to queue a secure CSV, XLSX, PDF, or JSON export.
                  </p>
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-medium text-white">{job.export_name}</td>
                  <td className="py-3 px-4 text-xs font-mono text-sky-300">{job.export_type}</td>
                  <td className="py-3 px-4 text-xs uppercase font-mono text-slate-300">
                    {job.format}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        STATUS_BADGES[job.status] || STATUS_BADGES.QUEUED
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300 tabular-nums">
                    {job.progress ?? 0}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-300">
                    {job.total_records ?? 0}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-400">
                    {job.file_size ? `${(job.file_size / 1024).toFixed(1)} KB` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspect(job)}
                        className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                        title="View details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {job.status === 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => onDownload(job)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      )}
                      {(job.status === 'QUEUED' || job.status === 'PROCESSING') && (
                        <button
                          type="button"
                          onClick={() => onCancel(job)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
