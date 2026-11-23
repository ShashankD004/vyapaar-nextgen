import React, { useState } from 'react';
import { X, ShieldAlert } from 'lucide-react';

export function CreateCaseModal({ isOpen, onClose, onSubmit, customers = [], invoices = [] }) {
  if (!isOpen) return null;

  const [customerId, setCustomerId] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [caseType, setCaseType] = useState('customer_level');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerId) {
      setError('Please select a customer');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onSubmit({
        customerId,
        invoiceId: invoiceId || null,
        caseType,
        notes: notes || null
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create collection case');
    } finally {
      setLoading(false);
    }
  };

  const filteredInvoices = invoices.filter((i) => i.customer_id === customerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-semibold text-white">Open Collection Case</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Customer *</label>
            <select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setInvoiceId('');
              }}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            >
              <option value="">Select customer account...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.customer_name || c.name} ({c.customer_code || 'ID: ' + c.id.slice(0, 8)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Case Scope</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCaseType('customer_level')}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  caseType === 'customer_level'
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Customer Level (Entire Account)
              </button>
              <button
                type="button"
                onClick={() => setCaseType('invoice_level')}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  caseType === 'invoice_level'
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Invoice Level (Specific Bill)
              </button>
            </div>
          </div>

          {caseType === 'invoice_level' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Select Invoice *</label>
              <select
                value={invoiceId}
                onChange={(e) => setInvoiceId(e.target.value)}
                required={caseType === 'invoice_level'}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">Select invoice to recover...</option>
                {filteredInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoice_number} &mdash; Balance: ₹{inv.balance_due} (Due: {inv.due_date})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Case Notes & Background</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Record preliminary recovery notes or past communication..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Open Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
