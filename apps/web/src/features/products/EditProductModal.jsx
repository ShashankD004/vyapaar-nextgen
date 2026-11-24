import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export function EditProductModal({
  product,
  onClose,
  onSubmit,
  categories,
  units,
  taxCategories,
  canEditPrice,
  canEditCost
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
    reorderLevel: '',
    priceChangeReason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!product) return;
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      productType: product.product_type || 'good',
      description: product.description || '',
      categoryId: product.category_id || '',
      subcategoryId: product.subcategory_id || '',
      unitId: product.unit_id || '',
      taxCategoryId: product.tax_category_id || '',
      hsnSacCode: product.hsn_sac_code || '',
      sellingPrice: product.selling_price || '0.00',
      purchaseCost: product.purchase_cost || '',
      currency: product.currency || 'INR',
      isTaxInclusive: Boolean(product.is_tax_inclusive),
      trackInventory: Boolean(product.track_inventory),
      reorderLevel: product.reorder_level !== null && product.reorder_level !== undefined ? String(product.reorder_level) : '',
      priceChangeReason: ''
    });
  }, [product]);

  if (!product) return null;

  const parentCategories = (categories || []).filter((c) => !c.parent_id);
  const childCategories = (categories || []).filter(
    (c) => form.categoryId && c.parent_id === form.categoryId
  );

  const priceModified =
    String(form.sellingPrice) !== String(product.selling_price) ||
    (canEditCost && String(form.purchaseCost || '') !== String(product.purchase_cost || ''));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        productType: form.productType,
        description: form.description.trim() || null,
        categoryId: form.categoryId || null,
        subcategoryId: form.subcategoryId || null,
        unitId: form.unitId || null,
        taxCategoryId: form.taxCategoryId || null,
        hsnSacCode: form.hsnSacCode.trim() || null,
        currency: form.currency,
        isTaxInclusive: Boolean(form.isTaxInclusive),
        trackInventory: Boolean(form.trackInventory),
        reorderLevel: form.reorderLevel !== '' ? Number(form.reorderLevel) : null
      };

      if (canEditPrice && String(form.sellingPrice) !== String(product.selling_price)) {
        payload.sellingPrice = form.sellingPrice;
      }
      if (canEditCost && String(form.purchaseCost || '') !== String(product.purchase_cost || '')) {
        payload.purchaseCost = form.purchaseCost === '' ? null : form.purchaseCost;
      }
      if (priceModified && form.priceChangeReason.trim()) {
        payload.priceChangeReason = form.priceChangeReason.trim();
      }

      await onSubmit(product.id, payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update product');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Edit Product — {product.sku}</h2>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">Item Name *</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">SKU *</label>
              <input
                required
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Type</label>
              <select
                value={form.productType}
                onChange={(e) => setForm({ ...form, productType: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="good">Good</option>
                <option value="service">Service</option>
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
              <label className="block text-xs font-medium text-slate-300 mb-1">Unit</label>
              <select
                value={form.unitId}
                onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">None</option>
                {(units || []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tax Slab</label>
              <select
                value={form.taxCategoryId}
                onChange={(e) => setForm({ ...form, taxCategoryId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">None</option>
                {(taxCategories || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.tax_rate}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">HSN / SAC</label>
              <input
                type="text"
                value={form.hsnSacCode}
                onChange={(e) => setForm({ ...form, hsnSacCode: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Selling Price {!canEditPrice && '(read-only)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={!canEditPrice}
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white disabled:opacity-50 focus:outline-none focus:border-sky-500"
              />
            </div>

            {canEditCost && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Purchase Cost
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.purchaseCost}
                  onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            )}

            {priceModified && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-amber-300 mb-1">
                  Price Change Reason (recorded in audit history)
                </label>
                <input
                  type="text"
                  value={form.priceChangeReason}
                  onChange={(e) => setForm({ ...form, priceChangeReason: e.target.value })}
                  placeholder="e.g. Supplier cost adjustment / Q4 price list"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-amber-500/40 rounded-lg text-white focus:outline-none focus:border-amber-400"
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
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
