import React, { useState, useEffect } from 'react';
import { X, Play } from 'lucide-react';

export function ReportBuilderModal({ report, isOpen, onClose, onSubmit, isSubmitting }) {
  const [format, setFormat] = useState('json');
  const [executionMode, setExecutionMode] = useState('live');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [currency, setCurrency] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedColumns, setSelectedColumns] = useState([]);

  useEffect(() => {
    if (report) {
      setFormat('json');
      setExecutionMode('live');
      setTimezone('Asia/Kolkata');
      setCurrency('');
      setStatusFilter('');
      const cols = report.defaultColumns || report.allowed_columns || [];
      setSelectedColumns(cols.map((c) => (typeof c === 'string' ? c : c.key)));
    }
  }, [report]);

  if (!isOpen || !report) return null;

  const toggleColumn = (key) => {
    setSelectedColumns((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const filters = {};
    if (currency) filters.currency = currency;
    if (statusFilter) filters.status = statusFilter;

    onSubmit?.(report.code || report.report_code, {
      format,
      executionMode,
      timezone,
      filters,
      selectedColumns: selectedColumns.length > 0 ? selectedColumns : undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono text-sky-400">{report.code || report.report_code}</span>
            <h3 className="text-lg font-bold text-white">{report.name}</h3>
            <p className="text-xs text-slate-400 mt-1">{report.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="report-format">
                Output Format
              </label>
              <select
                id="report-format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              >
                {(report.supportedFormats || ['json', 'csv', 'xlsx', 'pdf']).map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="report-mode">
                Execution Mode
              </label>
              <select
                id="report-mode"
                value={executionMode}
                onChange={(e) => setExecutionMode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              >
                <option value="live">Live (Immediate)</option>
                <option value="snapshot">Snapshot (Background)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="report-timezone">
                Timezone
              </label>
              <input
                id="report-timezone"
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="report-currency">
                Currency Filter
              </label>
              <input
                id="report-currency"
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                placeholder="e.g. INR"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="report-status">
                Status Filter
              </label>
              <input
                id="report-status"
                type="text"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              />
            </div>
          </div>

          {Array.isArray(report.defaultColumns) && report.defaultColumns.length > 0 && (
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">Columns</span>
              <div className="flex flex-wrap gap-2">
                {report.defaultColumns.map((col) => {
                  const active = selectedColumns.includes(col.key);
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => toggleColumn(col.key)}
                      className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                        active
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      {col.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Running...' : 'Execute Report'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
