import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Download,
  Send,
  CheckCircle2,
  XCircle,
  FileCheck2,
  ArrowDownCircle,
  Ban,
  Activity
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';
import {
  fetchCreditNoteById,
  submitCreditNote,
  approveCreditNote,
  rejectCreditNote,
  issueCreditNote,
  applyCreditNote,
  voidCreditNote,
  downloadCreditNotePdf
} from '../../services/api.js';

export function CreditNoteDetail({ creditNoteId, token, organizationId, onBack, onActionSuccess }) {
  const [cn, setCn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCreditNoteById(creditNoteId, token, organizationId);
      setCn(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load credit note');
    } finally {
      setLoading(false);
    }
  }, [creditNoteId, token, organizationId]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(fn, successMsg) {
    setBusy(true);
    try {
      await fn();
      await load();
      if (onActionSuccess) onActionSuccess(successMsg);
    } catch (err) {
      setError(err.message || 'Operation failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleDownloadPdf() {
    try {
      const blob = await downloadCreditNotePdf(cn.id, token, organizationId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cn.credit_note_number || cn.draft_reference}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Failed to download PDF');
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
        Loading credit note details...
      </div>
    );
  }

  if (error && !cn) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-300">
        <p className="font-semibold">{error}</p>
        <button type="button" onClick={onBack} className="mt-3 text-sm text-sky-400 hover:underline">
          Back to Credit Notes
        </button>
      </div>
    );
  }

  if (!cn) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Credit Notes</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>PDF Snapshot</span>
          </button>

          {cn.status === 'DRAFT' && (
            <Can permission={PERMISSIONS.CREDIT_NOTES_SUBMIT}>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => submitCreditNote(cn.id, token, organizationId), 'Submitted for approval')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit</span>
              </button>
            </Can>
          )}

          {cn.status === 'PENDING_APPROVAL' && (
            <Can permission={PERMISSIONS.CREDIT_NOTES_APPROVE}>
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(() => approveCreditNote(cn.id, token, organizationId), 'Credit note approved')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => rejectCreditNote(cn.id, 'Returned for revision', token, organizationId),
                      'Credit note rejected back to draft'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </>
            </Can>
          )}

          {(cn.status === 'APPROVED' || cn.status === 'DRAFT') && (
            <Can permission={PERMISSIONS.CREDIT_NOTES_ISSUE}>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => issueCreditNote(cn.id, token, organizationId), 'Credit note issued')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Issue</span>
              </button>
            </Can>
          )}

          {(cn.status === 'ISSUED' || cn.status === 'PARTIALLY_APPLIED') && (
            <Can permission={PERMISSIONS.CREDIT_NOTES_APPLY}>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => applyCreditNote(cn.id, {}, token, organizationId),
                    'Credit applied to invoice balance'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
              >
                <ArrowDownCircle className="w-3.5 h-3.5" />
                <span>Apply to Invoice</span>
              </button>
            </Can>
          )}

          {['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ISSUED'].includes(cn.status) &&
            Number(cn.applied_amount) === 0 && (
              <Can permission={PERMISSIONS.CREDIT_NOTES_VOID}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      () => voidCreditNote(cn.id, 'Voided by authorized operator', token, organizationId),
                      'Credit note voided'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Void</span>
                </button>
              </Can>
            )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Header Card */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">
                {cn.credit_note_number || cn.draft_reference}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                {String(cn.status).replace(/_/g, ' ')}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white mt-2">{cn.customer_name}</h2>
            <p className="text-xs text-slate-400 mt-1">
              Original Invoice: <span className="font-mono text-slate-200">{cn.invoice_number_snapshot}</span> ({cn.invoice_date_snapshot})
              {cn.customer_gstin ? ` • GSTIN: ${cn.customer_gstin}` : ''}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400">Total Credit</p>
            <p className="text-3xl font-bold text-white tabular-nums mt-0.5">
              {cn.currency} {cn.total_amount}
            </p>
            <p className="text-xs text-emerald-400 mt-0.5">
              Applied: {cn.currency} {cn.applied_amount} • Remaining: {cn.currency} {cn.remaining_credit_amount}
            </p>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
        <div className="px-5 py-3 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Credit Note Line Snapshots
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4">#</th>
              <th className="py-2.5 px-4">Item</th>
              <th className="py-2.5 px-4">HSN/SAC</th>
              <th className="py-2.5 px-4 text-right">Qty</th>
              <th className="py-2.5 px-4 text-right">Unit Price</th>
              <th className="py-2.5 px-4 text-right">Taxable</th>
              <th className="py-2.5 px-4 text-right">Tax</th>
              <th className="py-2.5 px-4 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {(cn.lines || []).map((line) => (
              <tr key={line.id}>
                <td className="py-2.5 px-4 text-slate-500 font-mono">{line.line_number}</td>
                <td className="py-2.5 px-4 text-white font-medium">
                  {line.sku_snapshot ? `[${line.sku_snapshot}] ` : ''}
                  {line.product_name_snapshot}
                </td>
                <td className="py-2.5 px-4 font-mono text-slate-400">{line.hsn_sac_snapshot || '—'}</td>
                <td className="py-2.5 px-4 text-right font-mono text-slate-200">{line.quantity}</td>
                <td className="py-2.5 px-4 text-right font-mono text-slate-200">{line.unit_price}</td>
                <td className="py-2.5 px-4 text-right font-mono text-slate-300">{line.taxable_amount}</td>
                <td className="py-2.5 px-4 text-right font-mono text-slate-300">
                  {line.tax_amount} ({line.tax_rate_snapshot}%)
                </td>
                <td className="py-2.5 px-4 text-right font-semibold text-white tabular-nums">
                  {line.line_total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* GST Tax Breakdown & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-white mb-3">GST Tax Breakdown</h3>
          {(cn.taxSnapshots || []).length === 0 ? (
            <p className="text-xs text-slate-500">Zero-rated / non-taxable adjustment</p>
          ) : (
            <div className="space-y-2 text-xs">
              {cn.taxSnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800"
                >
                  <span className="text-slate-300 font-medium">
                    {snap.tax_component} ({snap.tax_rate}%) on {cn.currency} {snap.taxable_amount}
                  </span>
                  <span className="font-mono text-white font-semibold">
                    {cn.currency} {snap.tax_amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">Audit &amp; Lifecycle Timeline</h3>
          </div>
          <div className="space-y-2 text-xs">
            {(cn.activities || []).map((act) => (
              <div key={act.id} className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <p className="text-slate-200 font-medium">{act.title}</p>
                {act.description && <p className="text-slate-400 mt-0.5">{act.description}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
