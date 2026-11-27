import React from 'react';
import { Search, Eye, ChevronLeft, ChevronRight, FileMinus2 } from 'lucide-react';

const STATUS_STYLES = {
  DRAFT: 'bg-slate-800 text-slate-300 border-slate-700',
  PENDING_APPROVAL: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  APPROVED: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  ISSUED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  PARTIALLY_APPLIED: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  FULLY_APPLIED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  VOIDED: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export function CreditNoteList({
  creditNotes = [],
  filters,
  onFilterChange,
  meta,
  loading,
  onView
}) {
  const pagination = meta?.pagination || {
    page: filters.page || 1,
    limit: filters.limit || 20,
    total: creditNotes.length,
    totalPages: 1
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-800 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.q || ''}
            onChange={(e) => onFilterChange({ ...filters, q: e.target.value, page: 1 })}
            placeholder="Search by CN number, invoice, or customer..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <select
          value={filters.status || ''}
          onChange={(e) =>
            onFilterChange({ ...filters, status: e.target.value || undefined, page: 1 })
          }
          className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="ISSUED">Issued</option>
          <option value="PARTIALLY_APPLIED">Partially Applied</option>
          <option value="FULLY_APPLIED">Fully Applied</option>
          <option value="VOIDED">Voided</option>
        </select>

        <input
          type="date"
          value={filters.dateFrom || ''}
          onChange={(e) =>
            onFilterChange({ ...filters, dateFrom: e.target.value || undefined, page: 1 })
          }
          className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
          title="Issue Date From"
        />

        <input
          type="date"
          value={filters.dateTo || ''}
          onChange={(e) =>
            onFilterChange({ ...filters, dateTo: e.target.value || undefined, page: 1 })
          }
          className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
          title="Issue Date To"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4">Credit Note #</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Original Invoice</th>
              <th className="py-3 px-4">Issue Date</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-right">Applied</th>
              <th className="py-3 px-4 text-right">Remaining</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-sm">
            {loading ? (
              <tr>
                <td colSpan={10} className="py-10 text-center text-slate-400">
                  Loading credit notes...
                </td>
              </tr>
            ) : creditNotes.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-400">
                  <FileMinus2 className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                  <p className="font-medium text-slate-300">No credit notes found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Create a credit note against an issued invoice or clear active filters.
                  </p>
                </td>
              </tr>
            ) : (
              creditNotes.map((cn) => (
                <tr key={cn.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-sky-300">
                    <button
                      type="button"
                      onClick={() => onView(cn)}
                      className="hover:underline text-left"
                    >
                      {cn.credit_note_number || cn.draft_reference}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-white font-medium">{cn.customer_name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-300">
                    {cn.invoice_number_snapshot}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">{cn.issue_date}</td>
                  <td className="py-3 px-4 text-xs text-slate-400 capitalize">
                    {String(cn.reason_code || '').replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-white tabular-nums">
                    {cn.currency} {cn.total_amount}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-300 tabular-nums">
                    {cn.currency} {cn.applied_amount}
                  </td>
                  <td className="py-3 px-4 text-right text-amber-300 tabular-nums">
                    {cn.currency} {cn.remaining_credit_amount}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        STATUS_STYLES[cn.status] || STATUS_STYLES.DRAFT
                      }`}
                    >
                      {String(cn.status).replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onView(cn)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <span>
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onFilterChange({ ...filters, page: pagination.page - 1 })}
            className="p-1.5 rounded border border-slate-700 disabled:opacity-40 hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onFilterChange({ ...filters, page: pagination.page + 1 })}
            className="p-1.5 rounded border border-slate-700 disabled:opacity-40 hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
