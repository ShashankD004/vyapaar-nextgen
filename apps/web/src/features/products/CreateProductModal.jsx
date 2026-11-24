import React, { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { checkProductDuplicates } from '../../services/api.js';

export function CreateProductModal({
  isOpen,
  onClose,
  onSubmit,
  categories,
  units,
  taxCategories,
  canEditCost,
  token,
  organizationId
}) {
  const [form, setForm] = useState({
    name: '',
    sku: '',
    productType: 'good',
    description: '',
    categoryId: '',
    subcategoryId: '',
    unitId: '',
    taxCategoryId: '',
    hsnSacCode: '',
    sellingPrice: '',
    purchaseCost: '',
    currency: 'INR',
    isTaxInclusive: false,
    trackInventory: false,
    reorderLevel: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [dupResult, setDupResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (!form.name && !form.sku && !form.hsnSacCode) {
      setDupResult(null);
      return;
    }

    const handle = setTimeout(async () => {
      try {
        const res = await checkProductDuplicates(
          {
            name: form.name.trim() || undefined,
            sku: form.sku.trim() || undefined,
            hsnSacCode: form.hsnSacCode.trim() || undefined
          },
          token,
          organizationId
        );
        setDupResult(res.data);
      } catch (_err) {
        // Ignore if user lacks duplicate-check permission
      }
    }, 350);

    return () => clearTimeout(handle);
  }, [isOpen, form.name, form.sku, form.hsnSacCode, token, organizationId]);

  if (!isOpen) return null;

  const parentCategories = (categories || []).filter((c) => !c.parent_id);
  const childCategories = (categories || []).filter(
    (c) => form.categoryId && c.parent_id === form.categoryId
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim() || undefined,
        productType: form.productType,
        description: form.description.trim() || undefined,
        categoryId: form.categoryId || null,
        subcategoryId: form.subcategoryId || null,
        unitId: form.unitId || null,
        taxCategoryId: form.taxCategoryId || null,
        hsnSacCode: form.hsnSacCode.trim() || null,
        sellingPrice: form.sellingPrice,
        ...(canEditCost && form.purchaseCost !== ''
          ? { purchaseCost: form.purchaseCost }
          : {}),
        currency: form.currency || 'INR',
        isTaxInclusive: Boolean(form.isTaxInclusive),
        trackInventory: Boolean(form.trackInventory),
        reorderLevel: form.reorderLevel !== '' ? Number(form.reorderLevel) : null
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create catalog item');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Add Product or Service</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
              {error}
            </div>
          )}

          {dupResult?.hasDuplicates && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {dupResult.hasBlockingSkuConflict
                    ? 'Blocking SKU conflict detected:'
                    : 'Similar catalog items exist:'}
                </p>
                <ul className="mt-1 space-y-0.5 text-amber-300/90">
                  {dupResult.matches.slice(0, 3).map((m) => (
                    <li key={m.id}>
                      {m.sku} — {m.name} ({m.matchReasons.join(', ')})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Item Name *
              </label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Cloud Hosting Annual Plan"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                SKU (leave blank for auto PRD-######)
              </label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="Optional custom SKU"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Type *</label>
              <select
                value={form.productType}
                onChange={(e) => setForm({ ...form, productType: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="good">Good (Physical / Stockable)</option>
                <option value="service">Service (Consulting / Retainer / SaaS)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value, subcategoryId: '' })
                }
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">Uncategorized</option>
                {parentCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Subcategory</label>
              <select
                value={form.subcategoryId}
                disabled={childCategories.length === 0}
                onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white disabled:opacity-50 focus:outline-none focus:border-sky-500"
              >
                <option value="">None</option>
                {childCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Unit of Measurement
              </label>
              <select
                value={form.unitId}
                onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">Select unit...</option>
                {(units || []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tax Category (GST Slab)
              </label>
              <select
                value={form.taxCategoryId}
                onChange={(e) => setForm({ ...form, taxCategoryId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">Select GST slab...</option>
                {(taxCategories || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.tax_rate}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                HSN / SAC Code (4-8 digits)
              </label>
              <input
                type="text"
                value={form.hsnSacCode}
                onChange={(e) => setForm({ ...form, hsnSacCode: e.target.value })}
                placeholder="e.g. 998313"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Currency</label>
              <input
                type="text"
                maxLength={3}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Selling Price *
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            {canEditCost && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Purchase Cost (internal only)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.purchaseCost}
                  onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })}
                  placeholder="Optional internal cost"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            )}

            <div className="sm:col-span-2 flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isTaxInclusive}
                  onChange={(e) => setForm({ ...form, isTaxInclusive: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950 text-sky-500"
                />
                <span>Selling price is inclusive of GST/tax</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.trackInventory}
                  onChange={(e) => setForm({ ...form, trackInventory: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950 text-indigo-500"
                />
                <span>Track inventory stock</span>
              </label>
            </div>

            {form.trackInventory && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Reorder Level (Alert threshold)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.reorderLevel}
                  onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
                  placeholder="e.g. 10 units"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>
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
              disabled={submitting || dupResult?.hasBlockingSkuConflict}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Catalog Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
