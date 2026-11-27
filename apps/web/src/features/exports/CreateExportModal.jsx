import React, { useState, useEffect } from 'react';
import { X, FileDown, AlertCircle } from 'lucide-react';
import { createExportJob } from '../../services/api.js';

export function CreateExportModal({ isOpen, onClose, templates = [], token, organizationId, onCreated }) {
  const [exportType, setExportType] = useState('invoices');
  const [format, setFormat] = useState('csv');
  const [exportName, setExportName] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedColumns, setSelectedColumns] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const activeTemplate = templates.find((t) => t.exportType === exportType) || templates[0];

  useEffect(() => {
    if (activeTemplate) {
      setSelectedColumns(activeTemplate.allowedColumns || []);
      if (!activeTemplate.supportedFormats.includes(format)) {
        setFormat(activeTemplate.supportedFormats[0] || 'csv');
      }
    }
  }, [exportType, templates]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  function toggleColumn(col) {
    setSelectedColumns((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (selectedColumns.length === 0) {
      setError('Select at least one permitted column');
      return;
    }

    setSubmitting(true);
    try {
      const filters = {};
      if (dateFrom) filters.dateFrom = dateFrom;
      if (dateTo) filters.dateTo = dateTo;

      const res = await createExportJob(
        {
          exportName: exportName.trim() || undefined,
          exportType,
          format,
          filters,
          selectedColumns
        },
        token,
        organizationId
      );
      if (onCreated) onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to queue export job');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create Business Data Export</h2>
              <p className="text-xs text-slate-400">
                Queued background generation with RBAC column enforcement &amp; formula safety
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Source Dataset *
              </label>
              <select
                value={exportType}
                onChange={(e) => setExportType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                {templates.map((t) => (
                  <option key={t.exportType} value={t.exportType}>
                    {t.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                File Format *
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white uppercase"
              >
                {(activeTemplate?.supportedFormats || ['csv', 'xlsx', 'pdf', 'json']).map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Export Label</label>
              <input
                type="text"
                value={exportName}
                onChange={(e) => setExportName(e.target.value)}
                placeholder="e.g. Q3 Karnataka Invoices"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Date From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Date To</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
          </div>

          {activeTemplate && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Permitted Columns ({selectedColumns.length} selected)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-slate-800 bg-slate-950/60">
                {activeTemplate.allowedColumns.map((col) => (
                  <label
                    key={col}
                    className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedColumns.includes(col)}
                      onChange={() => toggleColumn(col)}
                    />
                    <span className="font-mono">{col}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
            Record limit: up to 10,000 rows per export. Files expire automatically after 24 hours.
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {submitting ? 'Queueing Export...' : 'Queue Export Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
