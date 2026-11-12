import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Send,
  Edit3,
  Ban,
  CopyPlus,
  Download,
  FileCheck2,
  Trash2,
  History,
  Activity
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';
import { fetchInvoiceById, fetchInvoiceActivity } from '../../services/api.js';

export function InvoiceDetail({
  invoiceId,
  token,
  organizationId,
  auth = null,
  refreshKey = 0,
  onBack,
  onEditDraft,
  onPreview,
  onDeleteDraft,
  onIssue,
  onVoid,
  onRevise,
  onDownloadPdf
}) {
  const [invoice, setInvoice] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [issueConfirmOpen, setIssueConfirmOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [invRes, actRes] = await Promise.all([
        fetchInvoiceById(invoiceId, token, organizationId),
        fetchInvoiceActivity(invoiceId, token, organizationId).catch(() => ({ data: [] }))
      ]);
      setInvoice(invRes.data);
      setActivities(actRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load invoice details');
    } finally {
      setLoading(false);
    }
  }, [invoiceId, token, organizationId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail, refreshKey]);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
        Loading invoice document...
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-300">
        <p className="font-semibold">{error || 'Invoice not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-2 text-sm text-sky-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Invoices
        </button>
      </div>
    );
  }

  async function confirmVoid(e) {
    e.preventDefault();
    if (!voidReason.trim()) return;
    await onVoid(invoice, voidReason.trim());
    setVoidModalOpen(false);
    setVoidReason('');
    loadDetail();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Invoices</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(invoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-violet-300 hover:bg-slate-800"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Preview</span>
            </button>
          )}

          <Can any={[PERMISSIONS.INVOICES_EXPORT, PERMISSIONS.INVOICES_READ]} auth={auth}>
            <button
              type="button"
              onClick={() => onDownloadPdf(invoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-emerald-300 hover:bg-slate-800"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>
          </Can>

          {invoice.status === 'draft' && (
            <>
              <Can any={[PERMISSIONS.INVOICES_UPDATE, PERMISSIONS.INVOICES_UPDATE_DRAFT]} auth={auth}>
                <button
                  type="button"
                  onClick={() => onEditDraft(invoice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit Draft</span>
                </button>
              </Can>

              <Can permission={PERMISSIONS.INVOICES_ISSUE} auth={auth}>
                <button
                  type="button"
                  onClick={() => setIssueConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
                >
                  <Send className="w-4 h-4" />
                  <span>Issue Invoice</span>
                </button>
              </Can>

              {onDeleteDraft && (
                <Can permission={PERMISSIONS.INVOICES_DELETE_DRAFT} auth={auth}>
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(invoice)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Draft</span>
                  </button>
                </Can>
              )}
            </>
          )}

          <Can permission={PERMISSIONS.INVOICES_CREATE} auth={auth}>
            <button
              type="button"
              onClick={() => onRevise(invoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
            >
              <CopyPlus className="w-4 h-4" />
              <span>Create Revision Draft</span>
            </button>
          </Can>

          {invoice.status !== 'voided' && (
            <Can permission={PERMISSIONS.INVOICES_VOID} auth={auth}>
              <button
                type="button"
                onClick={() => setVoidModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
              >
                <Ban className="w-4 h-4" />
                <span>Void</span>
              </button>
            </Can>
          )}
        </div>
      </div>

      {/* Document Sheet */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">
                {invoice.invoice_number || invoice.draft_reference}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full capitalize bg-slate-800 text-slate-200 border border-slate-700">
                {invoice.status.replace('_', ' ')}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white mt-2">{invoice.customer_name}</h2>
            <p className="text-xs text-slate-400 mt-1">
              {invoice.customer_gstin ? `GSTIN: ${invoice.customer_gstin} • ` : ''}
              Supply: {invoice.supply_type.replace('_', ' ')}
              {invoice.po_number ? ` • PO: ${invoice.po_number}` : ''}
            </p>
          </div>

          <div className="text-right space-y-1 text-sm">
            <div className="text-xs text-slate-400">Grand Total</div>
            <div className="text-3xl font-bold text-white tabular-nums">
              {invoice.currency} {invoice.grand_total}
            </div>
            <div className="text-xs text-amber-300 tabular-nums">
              Balance Due: {invoice.currency} {invoice.balance_due} (Paid: {invoice.paid_amount})
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Item / Description</th>
                <th className="py-2 px-3 text-right">Qty</th>
                <th className="py-2 px-3 text-right">Rate</th>
                <th className="py-2 px-3 text-right">Tax</th>
                <th className="py-2 pl-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(invoice.lines || []).map((line) => (
                <tr key={line.id}>
                  <td className="py-2.5 pr-3 text-slate-500">{line.line_number}</td>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-white">{line.name_snapshot}</div>
                    <div className="text-xs text-slate-500">
                      {line.sku_snapshot ? `${line.sku_snapshot} ` : ''}
                      {line.hsn_sac_snapshot ? `• HSN/SAC ${line.hsn_sac_snapshot}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-300">
                    {line.quantity} {line.unit_code_snapshot || ''}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-300">
                    {line.unit_price}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-400">
                    {line.tax_rate}% ({line.tax_amount})
                  </td>
                  <td className="py-2.5 pl-3 text-right font-semibold text-white tabular-nums">
                    {line.line_total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary & GST Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              GST Tax Snapshot Breakdown
            </h4>
            {(invoice.taxSnapshots || []).length === 0 ? (
              <p className="text-xs text-slate-500">No tax charges applicable.</p>
            ) : (
              invoice.taxSnapshots.map((t) => (
                <div
                  key={t.id}
                  className="flex justify-between text-xs p-2 rounded bg-slate-950/60 border border-slate-800 text-slate-300"
                >
                  <span>
                    {t.tax_component} @ {t.tax_rate}% (on {t.taxable_amount})
                  </span>
                  <span className="font-mono font-semibold text-white">{t.tax_amount}</span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal</span>
              <span className="tabular-nums">{invoice.subtotal}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Discount Total</span>
              <span className="tabular-nums">-{invoice.discount_total}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Taxable Value</span>
              <span className="tabular-nums">{invoice.taxable_amount}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tax Total</span>
              <span className="tabular-nums">{invoice.tax_total}</span>
            </div>
            <div className="flex justify-between text-white font-bold pt-2 border-t border-slate-800">
              <span>Grand Total</span>
              <span className="tabular-nums">
                {invoice.currency} {invoice.grand_total}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Status History & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <History className="w-4 h-4 text-sky-400" />
            <h3 className="font-semibold text-white text-sm">Status History</h3>
          </div>
          <div className="space-y-2">
            {(invoice.statusHistory || []).map((st) => (
              <div
                key={st.id}
                className="p-2.5 rounded bg-slate-950/70 border border-slate-800 text-xs flex justify-between"
              >
                <span className="text-slate-200 capitalize">
                  {st.from_status ? `${st.from_status} -> ` : ''}
                  <strong>{st.to_status}</strong> ({st.reason})
                </span>
                <span className="text-slate-500">
                  {new Date(st.changed_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="font-semibold text-white text-sm">Audit Activity</h3>
          </div>
          <div className="space-y-2">
            {activities.map((act) => (
              <div
                key={act.id}
                className="p-2.5 rounded bg-slate-950/70 border border-slate-800 text-xs"
              >
                <div className="flex justify-between font-medium text-slate-200">
                  <span>{act.title}</span>
                  <span className="text-slate-500">
                    {new Date(act.created_at).toLocaleString()}
                  </span>
                </div>
                {act.description && <p className="text-slate-400 mt-1">{act.description}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Issue Confirmation Modal */}
      {issueConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Issue Official Invoice</h3>
            <p className="text-xs text-slate-300">
              Issuing locks customer/product snapshots and assigns an official sequential invoice number. Issued invoices cannot be edited directly. Proceed?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueConfirmOpen(false)}
                className="px-3 py-1.5 text-xs rounded border border-slate-700 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIssueConfirmOpen(false);
                  await onIssue(invoice);
                  loadDetail();
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-sky-500 text-slate-950 hover:bg-sky-400"
              >
                Confirm &amp; Issue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void Confirmation Modal */}
      {voidModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <form
            onSubmit={confirmVoid}
            className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-4"
          >
            <h3 className="text-lg font-semibold text-white">Void Invoice Document</h3>
            <p className="text-xs text-slate-400">
              Voiding marks this document as cancelled permanently with zero balance due. Provide an audit reason:
            </p>
            <input
              required
              minLength={3}
              type="text"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="e.g. Cancelled order per customer request"
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded border border-slate-700 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold rounded bg-rose-500 text-white hover:bg-rose-400"
              >
                Confirm Void
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
