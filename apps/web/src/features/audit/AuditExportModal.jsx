import React, { useState } from 'react';
import { X, FileSpreadsheet, Download, RefreshCw, ShieldAlert } from 'lucide-react';
import { exportAuditTrail } from '../../services/api.js';

export function AuditExportModal({ onClose, token, organizationId }) {
  const [format, setFormat] = useState('csv');
  const [category, setCategory] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const handleExport = async () => {
    try {
      setExporting(true);
      setError(null);

      const payload = {
        format,
        limit: 5000
      };
      if (category) payload.category = category;

      const res = await exportAuditTrail(payload, token, organizationId);
      if (!res.ok) {
        throw new Error(`Export failed with HTTP ${res.status}`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-export-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      onClose();
    } catch (err) {
      setError(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">Export Audit Trail</h3>
              <p className="text-xs text-slate-400">Download cryptographically verifiable audit logs</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 font-medium mb-1.5">Export File Format</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat('csv')}
                className={`py-2 px-3 rounded-lg border text-center font-semibold transition-colors ${
                  format === 'csv'
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                CSV (Spreadsheet)
              </button>
              <button
                type="button"
                onClick={() => setFormat('json')}
                className={`py-2 px-3 rounded-lg border text-center font-semibold transition-colors ${
                  format === 'json'
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                JSON (Raw Records)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-medium mb-1.5">Filter by Domain Category (Optional)</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="">All Categories</option>
              <option value="billing">Billing & Invoices</option>
              <option value="payments">Payments & Settlement</option>
              <option value="reconciliation">Reconciliation</option>
              <option value="collections">Collections</option>
              <option value="security">Security & Access</option>
            </select>
          </div>

          {/* Compliance notice */}
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Exporting audit logs is an auditable action. A corresponding <span className="font-mono text-sky-400">audit.export</span>{' '}
              security event will be permanently recorded in the ledger.
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {exporting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Generating...' : 'Download Export'}
          </button>
        </div>
      </div>
    </div>
  );
}
