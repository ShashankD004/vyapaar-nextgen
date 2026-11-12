import React from 'react';
import {
  Search,
  Eye,
  Send,
  Download,
  ChevronLeft,
  ChevronRight,
  FileX2
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

const STATUS_BADGE = {
  draft: 'bg-slate-700/60 text-slate-300 border-slate-600',
  issued: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  partially_paid: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  paid: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  voided: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export function InvoiceList({
  invoices,
  filters,
  onFilterChange,
  meta,
  loading,
  onView,
  onIssue,
  onDownloadPdf
}) {
  const pagination = meta?.pagination || {
    page: filters.page || 1,
    limit: filters.limit || 20,
    total: invoices.length,
    totalPages: 1
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      <div className="p-4 border-b border-slate-800 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.q || ''}
            onChange={(e) => onFilterChange({ ...filters, q: e.target.value, page: 1 })}
            placeholder="Search invoice #, draft ref, customer name, or PO #..."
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
          <option value="draft">Draft</option>
          <option value="issued">Issued</option>
          <option value="partially_paid">Partially Paid</option>
          <option value="paid">Paid</option>
          <option value="voided">Voided</option>
        </select>

        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-2">
          <input
            type="checkbox"
            checked={Boolean(filters.overdueOnly)}
            onChange={(e) =>
              onFilterChange({ ...filters, overdueOnly: e.target.checked, page: 1 })
            }
            className="rounded border-slate-700 bg-slate-950 text-sky-500"
          />
          <span>Overdue only</span>
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4">Invoice / Draft #</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Dates</th>
              <th className="py-3 px-4 text-right">Grand Total</th>
              <th className="py-3 px-4 text-right">Balance Due</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-sm">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  Loading invoices...
                </td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <FileX2 className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                  <p className="font-medium text-slate-300">No invoices found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Create a draft invoice or adjust search filters.
                  </p>
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => onView(inv)} className="text-left group">
                      <div className="font-mono font-semibold text-white group-hover:text-sky-400">
                        {inv.invoice_number || inv.draft_reference}
                      </div>
                      {inv.po_number && (
                        <div className="text-xs text-slate-500">PO: {inv.po_number}</div>
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-200 font-medium">{inv.customer_name}</div>
                    {inv.customer_gstin && (
                      <div className="text-xs font-mono text-slate-500">{inv.customer_gstin}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-400">
                    <div>Issued: {inv.issue_date}</div>
                    <div>Due: {inv.due_date}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-white tabular-nums">
                    {inv.currency} {inv.grand_total}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-amber-300 tabular-nums">
                    {inv.currency} {inv.balance_due}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border ${
                        STATUS_BADGE[inv.status] || STATUS_BADGE.draft
                      }`}
                    >
                      {inv.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onView(inv)}
                        title="View invoice"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadPdf(inv)}
                        title="Download PDF"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      {inv.status === 'draft' && (
                        <Can permission={PERMISSIONS.INVOICES_ISSUE}>
                          <button
                            type="button"
                            onClick={() => onIssue(inv)}
                            title="Issue official invoice"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </Can>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <span>
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} invoices)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onFilterChange({ ...filters, page: pagination.page - 1 })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-800 bg-slate-950 disabled:opacity-40 text-slate-200"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onFilterChange({ ...filters, page: pagination.page + 1 })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-800 bg-slate-950 disabled:opacity-40 text-slate-200"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
