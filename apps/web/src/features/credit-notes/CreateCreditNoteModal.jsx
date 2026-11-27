import React, { useState, useEffect } from 'react';
import { X, AlertCircle, FileMinus2, CheckSquare } from 'lucide-react';
import {
  fetchInvoices,
  fetchInvoiceById,
  fetchInvoiceCreditEligibility,
  createCreditNote,
  submitCreditNote
} from '../../services/api.js';

const REASON_OPTIONS = [
  { value: 'goods_returned', label: 'Goods Returned' },
  { value: 'service_cancelled', label: 'Service Cancelled / Reduced' },
  { value: 'pricing_error', label: 'Invoice Pricing Error' },
  { value: 'post_sale_discount', label: 'Post-Sale Discount' },
  { value: 'quantity_correction', label: 'Quantity Correction' },
  { value: 'tax_correction', label: 'GST / Tax Correction' },
  { value: 'commercial_adjustment', label: 'Commercial Adjustment' }
];

export function CreateCreditNoteModal({ isOpen, onClose, token, organizationId, onCreated }) {
  const [invoices, setInvoices] = useState([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [invoiceDetail, setInvoiceDetail] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [reasonCode, setReasonCode] = useState('goods_returned');
  const [reasonDescription, setReasonDescription] = useState('');
  const [lineSelections, setLineSelections] = useState([]);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !token || !organizationId) return;
    fetchInvoices({ limit: 50 }, token, organizationId)
      .then((res) => {
        const eligible = (res.data || []).filter((inv) =>
          ['issued', 'partially_paid', 'paid', 'overdue'].includes(String(inv.status).toLowerCase())
        );
        setInvoices(eligible);
      })
      .catch(() => setInvoices([]));
  }, [isOpen, token, organizationId]);

  useEffect(() => {
    if (!selectedInvoiceId || !token || !organizationId) {
      setInvoiceDetail(null);
      setEligibility(null);
      setLineSelections([]);
      return;
    }
    setLoadingInvoice(true);
    setError(null);
    Promise.all([
      fetchInvoiceById(selectedInvoiceId, token, organizationId),
      fetchInvoiceCreditEligibility(selectedInvoiceId, token, organizationId).catch(() => ({ data: null }))
    ])
      .then(([invRes, eligRes]) => {
        const inv = invRes.data;
        setInvoiceDetail(inv);
        setEligibility(eligRes.data);
        setLineSelections(
          (inv.lines || []).map((l) => ({
            selected: true,
            originalInvoiceLineId: l.id,
            name: l.name_snapshot,
            sku: l.sku_snapshot,
            maxQty: Number(l.quantity),
            quantity: String(l.quantity),
            unitPrice: String(l.unit_price),
            taxRate: String(l.tax_rate)
          }))
        );
      })
      .catch((err) => setError(err.message || 'Failed to load source invoice'))
      .finally(() => setLoadingInvoice(false));
  }, [selectedInvoiceId, token, organizationId]);

  if (!isOpen) return null;

  const estimatedTotal = lineSelections
    .filter((l) => l.selected && Number(l.quantity) > 0)
    .reduce((acc, l) => {
      const base = Number(l.quantity) * Number(l.unitPrice);
      const tax = invoiceDetail?.is_tax_inclusive ? 0 : base * (Number(l.taxRate) / 100);
      return acc + base + tax;
    }, 0);

  async function handleSave(andSubmit = false) {
    setError(null);
    const chosenLines = lineSelections
      .filter((l) => l.selected && Number(l.quantity) > 0)
      .map((l) => ({
        originalInvoiceLineId: l.originalInvoiceLineId,
        quantity: l.quantity
      }));

    if (chosenLines.length === 0) {
      setError('Select at least one invoice line with positive quantity');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createCreditNote(
        {
          invoiceId: selectedInvoiceId,
          reasonCode,
          reasonDescription: reasonDescription.trim() || null,
          lines: chosenLines
        },
        token,
        organizationId
      );
      if (andSubmit && res.data?.id) {
        await submitCreditNote(res.data.id, token, organizationId);
      }
      if (onCreated) onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create credit note');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <FileMinus2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create Credit Note</h2>
              <p className="text-xs text-slate-400">
                Issue a full or partial credit adjustment against an issued invoice
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Select Invoice */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                1. Source Issued Invoice *
              </label>
              <select
                value={selectedInvoiceId}
                onChange={(e) => setSelectedInvoiceId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                <option value="">Select eligible invoice...</option>
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoice_number} — {inv.customer_name} ({inv.currency} {inv.grand_total})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                2. Adjustment Reason *
              </label>
              <select
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                {REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Eligibility Summary */}
          {eligibility && (
            <div className="grid grid-cols-3 gap-3 p-3 rounded-xl border border-slate-800 bg-slate-950/70 text-xs">
              <div>
                <p className="text-slate-500">Original Invoice Total</p>
                <p className="text-white font-semibold mt-0.5">
                  {eligibility.currency} {eligibility.invoiceGrandTotal}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Previous Credits</p>
                <p className="text-amber-300 font-semibold mt-0.5">
                  {eligibility.currency} {eligibility.totalCredited}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Remaining Credit Eligibility</p>
                <p className="text-emerald-300 font-semibold mt-0.5">
                  {eligibility.currency} {eligibility.remainingEligibleCredit}
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Lines */}
          {loadingInvoice ? (
            <p className="text-xs text-slate-400">Loading invoice line snapshots...</p>
          ) : (
            lineSelections.length > 0 && (
              <div className="rounded-xl border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-2.5 w-8">
                        <CheckSquare className="w-3.5 h-3.5" />
                      </th>
                      <th className="p-2.5">Item Snapshot</th>
                      <th className="p-2.5 text-right">Max Qty</th>
                      <th className="p-2.5 text-right">Credit Qty</th>
                      <th className="p-2.5 text-right">Unit Price</th>
                      <th className="p-2.5 text-right">Tax %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {lineSelections.map((line, idx) => (
                      <tr key={line.originalInvoiceLineId}>
                        <td className="p-2.5">
                          <input
                            type="checkbox"
                            checked={line.selected}
                            onChange={(e) => {
                              const next = [...lineSelections];
                              next[idx].selected = e.target.checked;
                              setLineSelections(next);
                            }}
                          />
                        </td>
                        <td className="p-2.5 text-slate-200">
                          {line.sku ? `[${line.sku}] ` : ''}
                          {line.name}
                        </td>
                        <td className="p-2.5 text-right text-slate-400 font-mono">{line.maxQty}</td>
                        <td className="p-2.5 text-right">
                          <input
                            type="number"
                            min="0.0001"
                            max={line.maxQty}
                            step="any"
                            disabled={!line.selected}
                            value={line.quantity}
                            onChange={(e) => {
                              const next = [...lineSelections];
                              next[idx].quantity = e.target.value;
                              setLineSelections(next);
                            }}
                            className="w-24 px-2 py-1 text-right bg-slate-950 border border-slate-700 rounded text-white"
                          />
                        </td>
                        <td className="p-2.5 text-right font-mono text-slate-300">
                          {line.unitPrice}
                        </td>
                        <td className="p-2.5 text-right font-mono text-slate-400">
                          {line.taxRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Reason Notes / Commercial Justification
            </label>
            <textarea
              rows={2}
              value={reasonDescription}
              onChange={(e) => setReasonDescription(e.target.value)}
              placeholder="e.g. Damaged components returned against Delivery Challan DC-204"
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
          </div>

          {invoiceDetail && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <span className="text-slate-400">
                Estimated Credit (server recalculates exact BigInt GST totals on save):
              </span>
              <span className="text-base font-bold text-sky-300 tabular-nums">
                {invoiceDetail.currency} {estimatedTotal.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!selectedInvoiceId || submitting}
              onClick={() => handleSave(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={!selectedInvoiceId || submitting}
              onClick={() => handleSave(true)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              Save &amp; Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
