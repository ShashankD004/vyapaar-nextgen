import React from 'react';
import { Search, Filter, Eye, Layers, Receipt, ArrowUpDown } from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

const STATUS_BADGES = {
  unallocated: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  partially_allocated: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  fully_allocated: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  reversed: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
};

const METHOD_LABELS = {
  bank_transfer: 'Bank Transfer',
  upi: 'UPI',
  cheque: 'Cheque',
  cash: 'Cash',
  card: 'Card',
  other: 'Other'
};

export function PaymentList({
  payments,
  loading,
  filters,
  onFilterChange,
  meta,
  auth,
  onSelectPayment,
  onAllocatePayment,
  onViewReceipt
}) {
  return (
    <div className="bg-slate-900/70 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
      {/* Controls Bar */}
      <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-900/40">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search reference, customer, UTR, cheque..."
            value={filters.search || ''}
            onChange={(e) => onFilterChange({ search: e.target.value, page: 1 })}
            className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={filters.paymentMethod || ''}
            onChange={(e) => onFilterChange({ paymentMethod: e.target.value || undefined, page: 1 })}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="">All Methods</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="upi">UPI</option>
            <option value="cheque">Cheque</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="other">Other</option>
          </select>

          <select
            value={filters.paymentStatus || ''}
            onChange={(e) => onFilterChange({ paymentStatus: e.target.value || undefined, page: 1 })}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="">All Statuses</option>
            <option value="unallocated">Unallocated</option>
            <option value="partially_allocated">Partially Allocated</option>
            <option value="fully_allocated">Fully Allocated</option>
            <option value="reversed">Reversed</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
            <tr>
              <th className="py-3.5 px-4 font-semibold">Payment Ref</th>
              <th className="py-3.5 px-4 font-semibold">Date</th>
              <th className="py-3.5 px-4 font-semibold">Customer</th>
              <th className="py-3.5 px-4 font-semibold">Method & Ref</th>
              <th className="py-3.5 px-4 font-semibold text-right">Total Amount</th>
              <th className="py-3.5 px-4 font-semibold text-right">Allocated</th>
              <th className="py-3.5 px-4 font-semibold text-center">Status</th>
              <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  <div className="animate-spin w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full mx-auto mb-2" />
                  Loading payment records...
                </td>
              </tr>
            ) : !payments || payments.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  No payments found matching the current criteria.
                </td>
              </tr>
            ) : (
              payments.map((p) => {
                const statusCls = STATUS_BADGES[p.payment_status] || 'bg-slate-800 text-slate-400 border-slate-700';
                return (
                  <tr
                    key={p.id}
                    onClick={() => onSelectPayment(p.id)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-medium text-sky-400">
                      {p.payment_reference}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-400">
                      {p.payment_date}
                    </td>
                    <td className="py-3 px-4 font-medium text-white max-w-[200px] truncate">
                      {p.customer_name || p.customer_name_snapshot}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-medium text-slate-200">
                        {METHOD_LABELS[p.payment_method] || p.payment_method}
                      </span>
                      {p.external_reference && (
                        <span className="block text-slate-500 font-mono text-[11px] truncate max-w-[150px]">
                          {p.external_reference}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-white tabular-nums">
                      {p.currency} {p.amount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-400 tabular-nums">
                      {p.currency} {p.allocated_amount}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-medium border uppercase tracking-wide ${statusCls}`}>
                        {p.payment_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          title="View Details"
                          onClick={() => onSelectPayment(p.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {p.payment_status !== 'fully_allocated' && p.payment_status !== 'reversed' && (
                          <Can permission={PERMISSIONS.PAYMENTS_ALLOCATE} auth={auth}>
                            <button
                              type="button"
                              title="Allocate to Invoices"
                              onClick={() => onAllocatePayment(p)}
                              className="p-1.5 rounded-lg hover:bg-sky-500/20 text-sky-400 hover:text-sky-300"
                            >
                              <Layers className="w-4 h-4" />
                            </button>
                          </Can>
                        )}

                        <button
                          type="button"
                          title="Download Receipt"
                          onClick={() => onViewReceipt(p.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                        >
                          <Receipt className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {meta && meta.totalPages > 1 && (
        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing page <span className="font-semibold text-white">{meta.page}</span> of{' '}
            <span className="font-semibold text-white">{meta.totalPages}</span> ({meta.total} records)
          </div>
          <div className="flex gap-2">
            <button
              disabled={meta.page <= 1}
              onClick={() => onFilterChange({ page: meta.page - 1 })}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-md text-white font-medium transition-colors"
            >
              Previous
            </button>
            <button
              disabled={meta.page >= meta.totalPages}
              onClick={() => onFilterChange({ page: meta.page + 1 })}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-md text-white font-medium transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
