import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';

export function InvoiceDraftModal({
  isOpen,
  editingInvoice,
  customers,
  products,
  onClose,
  onSubmit
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [customerId, setCustomerId] = useState('');
  const [customerNameManual, setCustomerNameManual] = useState('');
  const [supplyType, setSupplyType] = useState('intra_state');
  const [placeOfSupply, setPlaceOfSupply] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [issueDate, setIssueDate] = useState(today);
  const [paymentTermsDays, setPaymentTermsDays] = useState(30);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState([
    { productId: '', name: '', quantity: '1', unitPrice: '0.00', taxRate: '18.00' }
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingInvoice) {
      setCustomerId(editingInvoice.customer_id || '');
      setCustomerNameManual(editingInvoice.customer_name || '');
      setSupplyType(editingInvoice.supply_type || 'intra_state');
      setPlaceOfSupply(editingInvoice.place_of_supply || '');
      setPoNumber(editingInvoice.po_number || '');
      setIssueDate(editingInvoice.issue_date || today);
      setPaymentTermsDays(editingInvoice.payment_terms_days ?? 30);
      setNotes(editingInvoice.notes || '');
      setLines(
        (editingInvoice.lines || []).map((l) => ({
          productId: l.product_id || '',
          sku: l.sku_snapshot || '',
          name: l.name_snapshot || '',
          hsnSacCode: l.hsn_sac_snapshot || '',
          unitCode: l.unit_code_snapshot || '',
          quantity: String(l.quantity),
          unitPrice: String(l.unit_price),
          taxRate: String(l.tax_rate)
        }))
      );
    } else {
      setCustomerId('');
      setCustomerNameManual('');
      setSupplyType('intra_state');
      setPlaceOfSupply('');
      setPoNumber('');
      setIssueDate(today);
      setPaymentTermsDays(30);
      setNotes('');
      setLines([{ productId: '', name: '', quantity: '1', unitPrice: '0.00', taxRate: '18.00' }]);
    }
    setError(null);
  }, [isOpen, editingInvoice, today]);

  if (!isOpen) return null;

  function handleSelectProduct(idx, productId) {
    const chosen = (products || []).find((p) => p.id === productId);
    setLines((prev) =>
      prev.map((row, i) =>
        i !== idx
          ? row
          : chosen
            ? {
                ...row,
                productId: chosen.id,
                sku: chosen.sku,
                name: chosen.name,
                hsnSacCode: chosen.hsn_sac_code || '',
                unitCode: chosen.unit?.code || '',
                unitPrice: chosen.selling_price || '0.00',
                taxRate: chosen.taxCategory?.tax_rate ? String(chosen.taxCategory.tax_rate) : row.taxRate
              }
            : { ...row, productId: '' }
      )
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const selectedCustomer = (customers || []).find((c) => c.id === customerId);
      const payload = {
        customerId,
        customerSnapshot: selectedCustomer
          ? {
              customer_code: selectedCustomer.customer_code,
              customer_name: selectedCustomer.customer_name,
              gstin: selectedCustomer.gstin || null
            }
          : customerNameManual.trim()
            ? { customer_name: customerNameManual.trim() }
            : undefined,
        supplyType,
        placeOfSupply: placeOfSupply.trim() || undefined,
        poNumber: poNumber.trim() || undefined,
        issueDate,
        paymentTermsDays: Number(paymentTermsDays),
        notes: notes.trim() || undefined,
        lines: lines.map((l) => ({
          productId: l.productId || undefined,
          sku: l.sku || undefined,
          name: l.name,
          hsnSacCode: l.hsnSacCode || undefined,
          unitCode: l.unitCode || undefined,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          taxRate: l.taxRate
        }))
      };

      await onSubmit(payload, editingInvoice?.id || null);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save invoice draft');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            {editingInvoice
              ? `Edit Draft — ${editingInvoice.draft_reference}`
              : 'Create Invoice Draft'}
          </h2>
          <button type="button" aria-label="Close modal" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Customer *
              </label>
              {customers && customers.length > 0 ? (
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="">Select customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.customer_code} — {c.customer_name || c.display_name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="text"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    placeholder="Customer UUID"
                    className="px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                  <input
                    type="text"
                    value={customerNameManual}
                    onChange={(e) => setCustomerNameManual(e.target.value)}
                    placeholder="Customer Display Name"
                    className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">GST Supply Type</label>
              <select
                value={supplyType}
                onChange={(e) => setSupplyType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                <option value="intra_state">Intra-State (CGST + SGST)</option>
                <option value="inter_state">Inter-State (IGST)</option>
                <option value="export">Export (Zero Rated)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Payment Terms (Days)
              </label>
              <input
                type="number"
                min="0"
                max="365"
                value={paymentTermsDays}
                onChange={(e) => setPaymentTermsDays(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">PO Number</label>
              <input
                type="text"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                placeholder="Optional buyer PO#"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Line Items
              </span>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { productId: '', name: '', quantity: '1', unitPrice: '0.00', taxRate: '18.00' }
                  ])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-slate-800 text-sky-400 hover:bg-slate-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line
              </button>
            </div>

            {lines.map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-lg border border-slate-800 bg-slate-950/60 items-end"
              >
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-slate-400 mb-1">Catalog Item</label>
                  <select
                    value={line.productId}
                    onChange={(e) => handleSelectProduct(idx, e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-slate-200"
                  >
                    <option value="">Custom item...</option>
                    {(products || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-slate-400 mb-1">Description *</label>
                  <input
                    required
                    type="text"
                    value={line.name}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">Qty *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, quantity: e.target.value } : r))
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">Rate *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={line.unitPrice}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, unitPrice: e.target.value } : r))
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-white"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-[11px] text-slate-400 mb-1">GST%</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={line.taxRate}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, taxRate: e.target.value } : r))
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded text-white"
                  />
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label={`Remove line ${idx + 1}`}
                    disabled={lines.length === 1}
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-400 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {submitting ? 'Saving Draft...' : 'Save Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
