import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

export function AllocatePaymentModal({
  isOpen,
  onClose,
  payment,
  invoices = [],
  onSubmit
}) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !payment) return null;

  const remaining = (Number(payment.amount) - Number(payment.allocated_amount)).toFixed(2);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!selectedInvoiceId) {
      setError('Please select an outstanding invoice');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setError('Please enter a positive allocation amount');
      return;
    }
    if (Number(amount) > Number(remaining)) {
      setError(`Allocation cannot exceed available payment balance of ${payment.currency} ${remaining}`);
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit(payment.id, {
        allocations: [{ invoiceId: selectedInvoiceId, amount }]
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to allocate payment');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-semibold text-white">Allocate Payment</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Reference: <span className="font-mono text-sky-400">{payment.payment_reference}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance Card */}
        <div className="my-4 p-3 bg-slate-800/60 rounded-lg border border-slate-700/60 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-400">Total Payment:</span>{' '}
            <span className="font-mono text-white font-medium">
              {payment.currency} {payment.amount}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Available to Allocate:</span>{' '}
            <span className="font-mono text-emerald-400 font-semibold">
              {payment.currency} {remaining}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label htmlFor="invoice-select" className="block text-xs font-medium text-slate-400 mb-1">
              Select Invoice to Settle <span className="text-rose-400">*</span>
            </label>
            <select
              id="invoice-select"
              value={selectedInvoiceId}
              onChange={(e) => {
                setSelectedInvoiceId(e.target.value);
                const inv = invoices.find((i) => i.id === e.target.value);
                if (inv) {
                  const bal = inv.balance_due || inv.balanceDue || '0.00';
                  // Pre-fill with the lesser of invoice balance or remaining payment
                  const fill = Math.min(Number(bal), Number(remaining)).toFixed(2);
                  setAmount(fill);
                }
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
              required
            >
              <option value="">Select outstanding invoice...</option>
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} &mdash; Balance Due: {inv.currency} {inv.balance_due || inv.balanceDue}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Allocation Amount ({payment.currency}) <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 font-mono"
              required
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-medium transition-colors disabled:opacity-50"
            >
              {submitting ? 'Allocating...' : 'Confirm Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
