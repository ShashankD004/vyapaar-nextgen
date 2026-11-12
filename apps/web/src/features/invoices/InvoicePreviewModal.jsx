import React from 'react';
import { X, FileCheck2 } from 'lucide-react';

export function InvoicePreviewModal({ previewData, onClose }) {
  if (!previewData) return null;
  const inv = previewData.invoice;
  if (!inv) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-sky-400" />
            <h2 className="text-base font-semibold text-white">{previewData.documentTitle}</h2>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          <div className="flex flex-wrap justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">Bill To (Snapshot)</div>
              <div className="text-lg font-bold text-white mt-0.5">{inv.customer_name}</div>
              {inv.customer_gstin && (
                <div className="text-xs font-mono text-slate-400">GSTIN: {inv.customer_gstin}</div>
              )}
              {inv.place_of_supply && (
                <div className="text-xs text-slate-400">Place of Supply: {inv.place_of_supply}</div>
              )}
            </div>
            <div className="text-right space-y-1 text-xs text-slate-300">
              <div className="font-mono text-sm font-bold text-sky-300">
                {previewData.displayNumber}
              </div>
              <div>Issue Date: {inv.issue_date}</div>
              <div>Due Date: {inv.due_date}</div>
              <div>Currency: {inv.currency}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3 text-right">Qty</th>
                  <th className="py-2 pr-3 text-right">Rate</th>
                  <th className="py-2 pr-3 text-right">Tax %</th>
                  <th className="py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(inv.lines || []).map((line) => (
                  <tr key={line.id || line.line_number}>
                    <td className="py-2 pr-3 text-slate-400">{line.line_number}</td>
                    <td className="py-2 pr-3 text-white font-medium">
                      {line.name_snapshot}
                      {line.hsn_sac_snapshot && (
                        <span className="ml-2 text-[11px] font-mono text-slate-500">
                          HSN/SAC {line.hsn_sac_snapshot}
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-300">
                      {line.quantity}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-300">
                      {line.unit_price}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-300">
                      {line.tax_rate}%
                    </td>
                    <td className="py-2 text-right tabular-nums font-semibold text-white">
                      {inv.currency} {line.line_total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
            <div className="text-xs text-slate-400 space-y-1">
              {inv.notes && (
                <div>
                  <span className="font-semibold text-slate-300">Notes:</span> {inv.notes}
                </div>
              )}
              {inv.terms_and_conditions && (
                <div>
                  <span className="font-semibold text-slate-300">Terms:</span>{' '}
                  {inv.terms_and_conditions}
                </div>
              )}
              {previewData.previewMode && (
                <p className="text-amber-300/90 mt-2">
                  Draft preview only — official sequence number assigned on issuance.
                </p>
              )}
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {inv.currency} {inv.subtotal}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Discounts</span>
                <span className="tabular-nums">
                  -{inv.currency} {inv.discount_total}
                </span>
              </div>
              {Object.entries(previewData.taxSummaryByComponent || {}).map(([comp, amt]) => (
                <div key={comp} className="flex justify-between text-slate-300">
                  <span>{comp}</span>
                  <span className="tabular-nums">
                    {inv.currency} {amt}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
                <span>Grand Total</span>
                <span className="tabular-nums">
                  {inv.currency} {inv.grand_total}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
