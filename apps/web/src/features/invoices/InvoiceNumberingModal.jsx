import React, { useState, useEffect } from 'react';
import { X, Hash } from 'lucide-react';

export function InvoiceNumberingModal({ isOpen, config, onClose, onSave }) {
  const [form, setForm] = useState({
    prefix: 'INV',
    numberingFormat: '{PREFIX}-{SEQ}',
    paddingLength: 6,
    resetPolicy: 'never',
    financialYear: '2026-27'
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (config) {
      setForm({
        prefix: config.prefix || 'INV',
        numberingFormat: config.numbering_format || '{PREFIX}-{SEQ}',
        paddingLength: config.padding_length || 6,
        resetPolicy: config.reset_policy || 'never',
        financialYear: config.financial_year || '2026-27'
      });
    }
  }, [config, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        prefix: form.prefix.trim().toUpperCase(),
        numberingFormat: form.numberingFormat.trim(),
        paddingLength: Number(form.paddingLength),
        resetPolicy: form.resetPolicy,
        financialYear: form.financialYear.trim()
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update numbering configuration');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-sky-400" />
            <h2 className="text-lg font-semibold text-white">Invoice Numbering Settings</h2>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          {config?.next_number_preview && (
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
              <span className="text-slate-400">Next Scheduled Number:</span>
              <span className="font-mono font-semibold text-sky-300">
                {config.next_number_preview}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Prefix</label>
              <input
                required
                type="text"
                value={form.prefix}
                onChange={(e) => setForm({ ...form, prefix: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Zero Padding Length</label>
              <input
                required
                type="number"
                min={3}
                max={10}
                value={form.paddingLength}
                onChange={(e) => setForm({ ...form, paddingLength: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1">
                Format Pattern (tokens: {'{PREFIX}'}, {'{FY}'}, {'{YYYY}'}, {'{SEQ}'})
              </label>
              <input
                required
                type="text"
                value={form.numberingFormat}
                onChange={(e) => setForm({ ...form, numberingFormat: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Reset Policy</label>
              <select
                value={form.resetPolicy}
                onChange={(e) => setForm({ ...form, resetPolicy: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                <option value="never">Continuous (Never reset)</option>
                <option value="financial_year">Annual Financial Year</option>
                <option value="calendar_year">Annual Calendar Year</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Financial Year (YYYY-YY)</label>
              <input
                required
                type="text"
                pattern="\d{4}-\d{2}"
                value={form.financialYear}
                onChange={(e) => setForm({ ...form, financialYear: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Numbering Config'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
