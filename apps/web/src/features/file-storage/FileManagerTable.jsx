import React from 'react';
import { Download, ShieldCheck, Trash2, Eye } from 'lucide-react';

export function FileManagerTable({ files = [], onInspect, onDownload, onVerifyIntegrity, onDelete }) {
  if (files.length === 0) {
    return (
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
        No files stored matching the current filter.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-slate-900/70 border border-slate-800 rounded-xl">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
          <tr>
            <th className="px-4 py-3 font-medium">File Name</th>
            <th className="px-4 py-3 font-medium">Owner Service</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Size</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Scan Status</th>
            <th className="px-4 py-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70 text-slate-200">
          {files.map((f) => (
            <tr key={f.id} className="hover:bg-slate-800/40">
              <td className="px-4 py-3 font-medium text-white">{f.originalFileName}</td>
              <td className="px-4 py-3 font-mono text-sky-400">{f.ownerService}</td>
              <td className="px-4 py-3 uppercase">{f.fileExtension}</td>
              <td className="px-4 py-3 font-mono">{f.fileSize} B</td>
              <td className="px-4 py-3">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {f.status}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-400">{f.scanStatus}</td>
              <td className="px-4 py-3 text-right">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onInspect?.(f)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                    title="Inspect details"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload?.(f)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-sky-500/20 text-sky-400"
                    title="Download"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onVerifyIntegrity?.(f)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-emerald-500/20 text-emerald-400"
                    title="Verify SHA-256"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete?.(f)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
