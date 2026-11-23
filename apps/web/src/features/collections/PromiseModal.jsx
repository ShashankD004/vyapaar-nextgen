import React, { useState } from 'react';
import { X, Calendar, DollarSign } from 'lucide-react';

export function PromiseModal({ isOpen, onClose, onSubmit, collectionCase }) {
  if (!isOpen || !collectionCase) return null;

  const [promisedAmount, setPromisedAmount] = useState(collectionCase.outstanding_amount_snapshot || '');
  const [promisedPaymentDate, setPromisedPaymentDate] = useState('');
  const [promiseSource, setPromiseSource] = useState('phone_call');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!promisedAmount || !promisedPaymentDate) {
      setError('Please provide promised amount and payment date');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onSubmit({
        caseId: collectionCase.id,
        invoiceId: collectionCase.invoice_id,
        promisedAmount,
        currency: collectionCase.currency || 'INR',
        promisedPaymentDate,
        promiseSource,
        notes: notes || null
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record promise');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Calendar className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-semibold text-white">Record Promise-to-Pay</h3>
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
            <label className="block text-xs font-medium text-slate-300 mb-1">Promised Amount ({collectionCase.currency || 'INR'}) *</label>
            <input
              type="number"
              step="0.01"
              value={promisedAmount}
              onChange={(e) => setPromisedAmount(e.target.value)}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">Outstanding: ₹{collectionCase.outstanding_amount_snapshot}</p>
          </div>

          <div>
            <label htmlFor="promisedPaymentDate" className="block text-xs font-medium text-slate-300 mb-1">Promised Payment Date *</label>
            <input
              id="promisedPaymentDate"
              type="date"
              value={promisedPaymentDate}
              onChange={(e) => setPromisedPaymentDate(e.target.value)}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Commitment Source</label>
            <select
              value={promiseSource}
              onChange={(e) => setPromiseSource(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            >
              <option value="phone_call">Phone Call</option>
              <option value="email">Email</option>
              <option value="portal">Customer Portal</option>
              <option value="meeting">In-Person Meeting</option>
              <option value="written_notice">Written Notice</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Commitment Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Document payment commitment terms..."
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
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? 'Recording...' : 'Save Promise'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
