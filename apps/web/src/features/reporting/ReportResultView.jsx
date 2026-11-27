import React from 'react';
import { Download, AlertTriangle } from 'lucide-react';

export function ReportResultView({ execution, onDownload }) {
  if (!execution) {
    return (
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
        Select or run a report to inspect its summary, currency totals, and tabular output.
      </div>
    );
  }

  const payload = execution.resultPayload || {};
  const columns = payload.columns || [];
  const rows = payload.rows || [];
  const currencyTotals = payload.currencyTotals || {};
  const partialSources = payload.partialSources || execution.metadata?.partialSources || [];

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white">{execution.reportCode}</h3>
            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {execution.status}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Format: {execution.format?.toUpperCase()} &bull; Rows: {execution.rowCount ?? rows.length} &bull; Timezone:{' '}
            {execution.timezone || 'Asia/Kolkata'}
          </p>
        </div>

        {execution.status === 'completed' && (
          <button
            type="button"
            onClick={() => onDownload?.(execution)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download {execution.format?.toUpperCase()}</span>
          </button>
        )}
      </div>

      {partialSources.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Partial upstream availability: {partialSources.join(', ')}</span>
        </div>
      )}

      {Object.keys(currencyTotals).length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(currencyTotals).map(([curr, totals]) => (
            <div key={curr} className="bg-slate-950/70 border border-slate-800 rounded-lg p-3">
              <div className="text-xs font-semibold text-sky-400 mb-1">Currency: {curr}</div>
              <div className="text-xs text-slate-300 space-y-0.5 font-mono">
                {Object.entries(totals).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-slate-400">{k}:</span>
                    <span>{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {rows.length > 0 && columns.length > 0 ? (
        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="px-3 py-2 font-medium whitespace-nowrap">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-200">
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40">
                  {columns.map((col) => (
                    <td key={col.key} className="px-3 py-2 whitespace-nowrap font-mono">
                      {row[col.key] !== null && row[col.key] !== undefined ? String(row[col.key]) : '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-xs text-slate-400">No tabular rows in this execution result.</div>
      )}
    </div>
  );
}
