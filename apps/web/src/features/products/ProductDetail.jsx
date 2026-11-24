import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Edit3,
  Archive,
  RotateCcw,
  History,
  Activity,
  Tag,
  ShieldCheck
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';
import {
  fetchProductById,
  fetchProductPriceHistory,
  fetchProductActivity
} from '../../services/api.js';

export function ProductDetail({
  productId,
  token,
  organizationId,
  canReadCost,
  canReadPriceHistory,
  canReadActivity,
  refreshKey = 0,
  onBack,
  onEdit,
  onArchive,
  onRestore
}) {
  const [product, setProduct] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const prodRes = await fetchProductById(productId, token, organizationId);
      setProduct(prodRes.data);

      const promises = [];
      if (canReadPriceHistory) {
        promises.push(
          fetchProductPriceHistory(productId, token, organizationId)
            .then((r) => setPriceHistory(r.data || []))
            .catch(() => setPriceHistory([]))
        );
      }
      if (canReadActivity) {
        promises.push(
          fetchProductActivity(productId, token, organizationId)
            .then((r) => setActivities(r.data || []))
            .catch(() => setActivities([]))
        );
      }
      await Promise.all(promises);
    } catch (err) {
      setError(err.message || 'Failed to load product details');
    } finally {
      setLoading(false);
    }
  }, [productId, token, organizationId, canReadPriceHistory, canReadActivity]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail, refreshKey]);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
        Loading item profile...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-300">
        <p className="font-semibold">{error || 'Product not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-2 text-sm text-sky-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to catalog
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </button>

        <div className="flex items-center gap-2">
          <Can permission={PERMISSIONS.PRODUCTS_UPDATE}>
            <button
              type="button"
              onClick={() => onEdit(product, loadDetail)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Item</span>
            </button>
          </Can>

          {product.status === 'active' ? (
            <Can permission={PERMISSIONS.PRODUCTS_ARCHIVE}>
              <button
                type="button"
                onClick={async () => {
                  await onArchive(product);
                  loadDetail();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
              >
                <Archive className="w-4 h-4" />
                <span>Archive</span>
              </button>
            </Can>
          ) : (
            <Can permission={PERMISSIONS.PRODUCTS_RESTORE}>
              <button
                type="button"
                onClick={async () => {
                  await onRestore(product);
                  loadDetail();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore</span>
              </button>
            </Can>
          )}
        </div>
      </div>

      {/* Overview Header */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">
                {product.sku}
              </span>
              <span className="text-xs px-2 py-0.5 rounded capitalize bg-slate-800 text-slate-300 border border-slate-700">
                {product.product_type}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full capitalize ${
                  product.status === 'active'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-700/60 text-slate-300 border border-slate-600'
                }`}
              >
                {product.status}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white mt-2">{product.name}</h2>
            {product.description && (
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">{product.description}</p>
            )}
          </div>

          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400">Selling Price</p>
            <p className="text-3xl font-bold text-white tabular-nums mt-0.5">
              {product.currency} {product.selling_price}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {product.is_tax_inclusive ? 'Tax Inclusive' : 'Tax Exclusive'}
              {product.unit ? ` • per ${product.unit.code}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-6 pt-6 border-t border-slate-800 text-sm">
          <div>
            <p className="text-xs text-slate-500">Category</p>
            <p className="text-slate-200 font-medium mt-0.5">
              {product.category ? product.category.name : 'Uncategorized'}
              {product.subcategory ? ` / ${product.subcategory.name}` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Tax Slab</p>
            <p className="text-slate-200 font-medium mt-0.5">
              {product.taxCategory
                ? `${product.taxCategory.name} (${product.taxCategory.tax_rate}%)`
                : 'Not assigned'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">HSN / SAC Code</p>
            <p className="text-slate-200 font-mono mt-0.5">{product.hsn_sac_code || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Inventory Tracking</p>
            <p className="text-slate-200 font-medium mt-0.5">
              {product.track_inventory
                ? `Enabled ${product.reorder_level ? `(min ${product.reorder_level})` : ''}`
                : 'Disabled (Non-stock)'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>Purchase Cost</span>
            </p>
            <p className="text-slate-200 font-medium tabular-nums mt-0.5">
              {canReadCost
                ? product.purchase_cost
                  ? `${product.currency} ${product.purchase_cost}`
                  : 'Not recorded'
                : 'Restricted'}
            </p>
          </div>
        </div>
      </div>

      {/* Price History & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-sky-400" />
            <h3 className="font-semibold text-white">Price Change History</h3>
          </div>
          {!canReadPriceHistory ? (
            <p className="text-xs text-slate-500">Price history access is restricted for your role.</p>
          ) : priceHistory.length === 0 ? (
            <p className="text-xs text-slate-500">No price history entries recorded.</p>
          ) : (
            <div className="space-y-3">
              {priceHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs"
                >
                  <div className="flex items-center justify-between font-medium text-slate-200">
                    <span>
                      {entry.previous_selling_price
                        ? `${entry.currency} ${entry.previous_selling_price} -> ${entry.new_selling_price}`
                        : `Initial: ${entry.currency} ${entry.new_selling_price}`}
                    </span>
                    <span className="text-slate-500">
                      {new Date(entry.changed_at).toLocaleString()}
                    </span>
                  </div>
                  {canReadCost && entry.new_purchase_cost && (
                    <div className="text-slate-400 mt-1">
                      Purchase cost: {entry.previous_purchase_cost || '—'} -&gt;{' '}
                      {entry.new_purchase_cost}
                    </div>
                  )}
                  {entry.change_reason && (
                    <div className="text-slate-400 mt-1 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-slate-500" />
                      <span>{entry.change_reason}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="font-semibold text-white">Catalog Activity Timeline</h3>
          </div>
          {!canReadActivity ? (
            <p className="text-xs text-slate-500">Activity log access is restricted for your role.</p>
          ) : activities.length === 0 ? (
            <p className="text-xs text-slate-500">No activities recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {activities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs"
                >
                  <div className="flex items-center justify-between font-medium text-slate-200">
                    <span>{act.title}</span>
                    <span className="text-slate-500">
                      {new Date(act.created_at).toLocaleString()}
                    </span>
                  </div>
                  {act.description && <p className="text-slate-400 mt-1">{act.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
