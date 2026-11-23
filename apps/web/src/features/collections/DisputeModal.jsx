import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

export function DisputeModal({ isOpen, onClose, onSubmit, collectionCase }) {
  if (!isOpen || !collectionCase) return null;

  const [disputeType, setDisputeType] = useState('incorrect_amount');
  const [description, setDescription] = useState('');
  const [disputeAmount, setDisputeAmount] = useState(collectionCase.outstanding_amount_snapshot || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description || !disputeAmount) {
      setError('Please provide dispute description and amount');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onSubmit({
        caseId: collectionCase.id,
        invoiceId: collectionCase.invoice_id,
        disputeType,
        description,
        disputeAmount,
        currency: collectionCase.currency || 'INR'
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to open dispute');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <AlertCircle className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-semibold text-white">Log Billing Dispute</h3>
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
            <label className="block text-xs font-medium text-slate-300 mb-1">Dispute Reason Type *</label>
            <select
              value={disputeType}
              onChange={(e) => setDisputeType(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            >
              <option value="incorrect_amount">Incorrect Amount</option>
              <option value="incorrect_tax">Incorrect Tax Rate</option>
              <option value="duplicate_invoice">Duplicate Invoice</option>
              <option value="goods_not_received">Goods Not Received</option>
              <option value="services_not_delivered">Services Not Delivered</option>
              <option value="payment_already_made">Payment Already Made</option>
              <option value="credit_note_pending">Credit Note Pending</option>
              <option value="pricing_disagreement">Pricing Disagreement</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Disputed Amount ({collectionCase.currency || 'INR'}) *</label>
            <input
              type="number"
              step="0.01"
              value={disputeAmount}
              onChange={(e) => setDisputeAmount(e.target.value)}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Detailed Description *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              placeholder="State customer claim, discrepancy basis, and supporting references..."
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
              className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Open Dispute'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
