import React, { useState } from 'react';
import {
  ArrowLeft,
  Receipt,
  Layers,
  RotateCcw,
  DollarSign,
  AlertTriangle,
  History,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

export function PaymentDetail({
  payment,
  auth,
  onBack,
  onAllocate,
  onReversePayment,
  onReverseAllocation,
  onRefund,
  onViewReceipt
}) {
  const [activeTab, setActiveTab] = useState('allocations');
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);
  const [reverseReason, setReverseReason] = useState('');
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [actionError, setActionError] = useState('');

  if (!payment) return null;

  const isReversed = payment.payment_status === 'reversed';
  const unallocated = (Number(payment.amount) - Number(payment.allocated_amount)).toFixed(2);

  async function handleConfirmReverse() {
    if (!reverseReason.trim()) {
      setActionError('Reversal reason is required');
      return;
    }
    try {
      await onReversePayment(payment.id, { reason: reverseReason });
      setIsReverseModalOpen(false);
      setReverseReason('');
    } catch (err) {
      setActionError(err.message || 'Failed to reverse payment');
    }
  }

  async function handleConfirmRefund() {
    if (!refundAmount || Number(refundAmount) <= 0) {
      setActionError('Positive refund amount is required');
      return;
    }
    if (!refundReason.trim()) {
      setActionError('Refund reason is required');
      return;
    }
    try {
      await onRefund(payment.id, { amount: refundAmount, reason: refundReason });
      setIsRefundModalOpen(false);
      setRefundAmount('');
      setRefundReason('');
    } catch (err) {
      setActionError(err.message || 'Failed to process refund');
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Payments</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onViewReceipt(payment.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium border border-slate-700 transition-colors"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Download Receipt</span>
          </button>

          {!isReversed && (
            <>
              {Number(unallocated) > 0 && (
                <Can permission={PERMISSIONS.PAYMENTS_ALLOCATE} auth={auth}>
                  <button
                    onClick={() => onAllocate(payment)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white rounded-lg text-xs font-medium transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Allocate to Invoices</span>
                  </button>
                </Can>
              )}

              {Number(unallocated) > 0 && (
                <Can permission={PERMISSIONS.PAYMENTS_REFUND} auth={auth}>
                  <button
                    onClick={() => {
                      setActionError('');
                      setRefundAmount(unallocated);
                      setIsRefundModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-medium transition-colors"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Record Refund</span>
                  </button>
                </Can>
              )}

              <Can permission={PERMISSIONS.PAYMENTS_REVERSE} auth={auth}>
                <button
                  onClick={() => {
                    setActionError('');
                    setIsReverseModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg text-xs font-medium transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reverse Payment</span>
                </button>
              </Can>
            </>
          )}
        </div>
      </div>

      {/* Primary Detail Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-white font-mono">{payment.payment_reference}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border uppercase tracking-wider ${
                isReversed
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  : payment.payment_status === 'fully_allocated'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}>
                {payment.payment_status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-sm text-slate-300 font-medium mt-1">
              {payment.customer_name || payment.customer_name_snapshot}
            </p>
          </div>

          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-xs text-slate-400">Total Collected</p>
              <p className="text-xl font-bold text-white font-mono mt-0.5">
                {payment.currency} {payment.amount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Allocated</p>
              <p className="text-xl font-bold text-emerald-400 font-mono mt-0.5">
                {payment.currency} {payment.allocated_amount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Unallocated</p>
              <p className="text-xl font-bold text-amber-400 font-mono mt-0.5">
                {payment.currency} {unallocated}
              </p>
            </div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-xs">
          <div>
            <span className="text-slate-500 block mb-0.5">Payment Method</span>
            <span className="text-white font-medium uppercase tracking-wide">
              {payment.payment_method?.replace('_', ' ')}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">Payment Date</span>
            <span className="text-white font-medium">{payment.payment_date}</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">External UTR / Cheque</span>
            <span className="text-white font-mono">{payment.external_reference || 'N/A'}</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">Bank Reference</span>
            <span className="text-white font-mono">{payment.bank_reference || 'N/A'}</span>
          </div>
        </div>

        {payment.notes && (
          <div className="mt-4 pt-4 border-t border-slate-800 text-xs">
            <span className="text-slate-500 block mb-1">Notes:</span>
            <p className="text-slate-300 bg-slate-800/40 p-3 rounded-lg border border-slate-800">
              {payment.notes}
            </p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-800 flex gap-6 text-sm">
        <button
          onClick={() => setActiveTab('allocations')}
          className={`pb-3 font-medium transition-colors border-b-2 ${
            activeTab === 'allocations'
              ? 'border-sky-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          Invoice Allocations ({payment.allocations?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('reversals')}
          className={`pb-3 font-medium transition-colors border-b-2 ${
            activeTab === 'reversals'
              ? 'border-sky-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          Reversals & Refunds ({(payment.reversals?.length || 0) + (payment.refunds?.length || 0)})
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          className={`pb-3 font-medium transition-colors border-b-2 ${
            activeTab === 'activity'
              ? 'border-sky-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          Audit Timeline ({payment.activities?.length || 0})
        </button>
      </div>

      {/* Tab 1: Allocations Table */}
      {activeTab === 'allocations' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-800/60 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 font-semibold">Invoice Number</th>
                <th className="py-3 px-4 font-semibold">Allocated Date</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
                <th className="py-3 px-4 font-semibold text-center">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {!payment.allocations || payment.allocations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No invoice allocations recorded yet.
                  </td>
                </tr>
              ) : (
                payment.allocations.map((alloc) => (
                  <tr key={alloc.id} className="hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-mono font-medium text-white">
                      {alloc.invoice_number_snapshot}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(alloc.allocated_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-white">
                      {alloc.currency} {alloc.allocated_amount}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border uppercase ${
                        alloc.allocation_status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        {alloc.allocation_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {alloc.allocation_status === 'active' && !isReversed && (
                        <Can permission={PERMISSIONS.PAYMENTS_REVERSE} auth={auth}>
                          <button
                            onClick={() => {
                              const reason = window.prompt('Enter reason for reversing this allocation:');
                              if (reason) {
                                onReverseAllocation(alloc.id, { reason });
                              }
                            }}
                            className="text-rose-400 hover:text-rose-300 font-medium text-xs underline"
                          >
                            Reverse
                          </button>
                        </Can>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Reversals & Refunds */}
      {activeTab === 'reversals' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden p-4">
            <h4 className="text-sm font-semibold text-white mb-3">Reversal Records</h4>
            {!payment.reversals || payment.reversals.length === 0 ? (
              <p className="text-xs text-slate-500">No payment reversals recorded.</p>
            ) : (
              <div className="space-y-3">
                {payment.reversals.map((r) => (
                  <div key={r.id} className="p-3 bg-slate-800/40 border border-rose-500/20 rounded-lg text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-mono font-bold text-rose-400">{r.reversal_reference}</span>
                      <span className="text-slate-400">{new Date(r.reversed_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-300">Amount: <span className="font-mono text-white">{payment.currency} {r.reversal_amount}</span></p>
                    <p className="text-slate-400 mt-1">Reason: {r.reversal_reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden p-4">
            <h4 className="text-sm font-semibold text-white mb-3">Refund Records</h4>
            {!payment.refunds || payment.refunds.length === 0 ? (
              <p className="text-xs text-slate-500">No refunds recorded.</p>
            ) : (
              <div className="space-y-3">
                {payment.refunds.map((rf) => (
                  <div key={rf.id} className="p-3 bg-slate-800/40 border border-amber-500/20 rounded-lg text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-mono font-bold text-amber-400">{rf.refund_reference}</span>
                      <span className="text-slate-400">{new Date(rf.refunded_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-300">Refund Amount: <span className="font-mono text-white">{payment.currency} {rf.refund_amount}</span></p>
                    <p className="text-slate-400 mt-1">Reason: {rf.refund_reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Audit Timeline */}
      {activeTab === 'activity' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="space-y-4">
            {!payment.activities || payment.activities.length === 0 ? (
              <p className="text-xs text-slate-500">No audit activity logged.</p>
            ) : (
              payment.activities.map((act) => (
                <div key={act.id} className="flex items-start gap-3 text-xs border-b border-slate-800/60 pb-3 last:border-b-0">
                  <div className="p-1.5 rounded-full bg-slate-800 text-sky-400 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">{act.title}</p>
                    <p className="text-slate-400 mt-0.5">{act.description}</p>
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      {new Date(act.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Reversal Confirmation Modal */}
      {isReverseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-white mb-2">Reverse Payment</h3>
            <p className="text-xs text-slate-400 mb-4">
              This action will reverse the payment, restore outstanding invoice balances, and record an immutable audit trail.
            </p>
            {actionError && (
              <div className="mb-3 p-2 bg-rose-500/10 border border-rose-500/30 rounded text-rose-400 text-xs">
                {actionError}
              </div>
            )}
            <textarea
              rows={3}
              placeholder="Enter mandatory reason for reversing payment..."
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white text-xs mb-4 focus:outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsReverseModalOpen(false)}
                className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReverse}
                className="px-4 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium"
              >
                Confirm Reversal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {isRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-white mb-2">Process Refund</h3>
            <p className="text-xs text-slate-400 mb-4">
              Refund is strictly bounded by the unallocated payment balance of {payment.currency} {unallocated}.
            </p>
            {actionError && (
              <div className="mb-3 p-2 bg-rose-500/10 border border-rose-500/30 rounded text-rose-400 text-xs">
                {actionError}
              </div>
            )}
            <div className="space-y-3 mb-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Refund Amount ({payment.currency})</label>
                <input
                  type="number"
                  step="0.01"
                  max={unallocated}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Refund Reason</label>
                <textarea
                  rows={2}
                  placeholder="Enter reason for customer refund..."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsRefundModalOpen(false)}
                className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRefund}
                className="px-4 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium"
              >
                Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
