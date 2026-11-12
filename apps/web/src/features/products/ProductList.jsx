import React from 'react';
import {
  Search,
  Eye,
  Edit3,
  Archive,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  PackageOpen
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

export function ProductList({
  products,
  categories,
  filters,
  onFilterChange,
  meta,
  loading,
  canReadCost,
  onView,
  onEdit,
  onArchive,
  onRestore
}) {
  const pagination = meta?.pagination || {
    page: filters.page || 1,
    limit: filters.limit || 20,
    total: products.length,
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
            placeholder="Search by SKU, name, or HSN/SAC code..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <select
          value={filters.productType || ''}
          onChange={(e) =>
            onFilterChange({ ...filters, productType: e.target.value || undefined, page: 1 })
          }
          className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
        >
          <option value="">All Types</option>
          <option value="good">Goods</option>
          <option value="service">Services</option>
        </select>

        <select
          value={filters.categoryId || ''}
          onChange={(e) =>
            onFilterChange({ ...filters, categoryId: e.target.value || undefined, page: 1 })
          }
          className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
        >
          <option value="">All Categories</option>
          {(categories || []).map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={filters.sortBy || 'created_at'}
          onChange={(e) => onFilterChange({ ...filters, sortBy: e.target.value, page: 1 })}
          className="px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
        >
          <option value="created_at">Sort: Newest</option>
          <option value="name">Sort: Name</option>
          <option value="sku">Sort: SKU</option>
          <option value="selling_price">Sort: Selling Price</option>
        </select>

        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-2">
          <input
            type="checkbox"
            checked={Boolean(filters.includeArchived)}
            onChange={(e) =>
              onFilterChange({ ...filters, includeArchived: e.target.checked, page: 1 })
            }
            className="rounded border-slate-700 bg-slate-950 text-sky-500 focus:ring-sky-500"
          />
          <span>Show archived</span>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4">SKU &amp; Item</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">HSN / SAC</th>
              <th className="py-3 px-4">Tax</th>
              <th className="py-3 px-4 text-right">Selling Price</th>
              {canReadCost && <th className="py-3 px-4 text-right">Purchase Cost</th>}
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-sm">
            {loading ? (
              <tr>
                <td colSpan={canReadCost ? 9 : 8} className="py-10 text-center text-slate-400">
                  Loading catalog items...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={canReadCost ? 9 : 8} className="py-12 text-center text-slate-400">
                  <PackageOpen className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                  <p className="font-medium text-slate-300">No catalog items found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Create a product or service, or clear active filters.
                  </p>
                </td>
              </tr>
            ) : (
              products.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onView(item)}
                      className="text-left group"
                    >
                      <div className="font-semibold text-white group-hover:text-sky-400 transition-colors">
                        {item.name}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">{item.sku}</div>
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${
                        item.product_type === 'service'
                          ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {item.product_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    {item.category ? item.category.name : <span className="text-slate-500">—</span>}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-300">
                    {item.hsn_sac_code || <span className="text-slate-500">—</span>}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">
                    {item.taxCategory
                      ? `${item.taxCategory.name} (${item.is_tax_inclusive ? 'Incl.' : 'Excl.'})`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-white tabular-nums">
                    {item.currency} {item.selling_price}
                    {item.unit ? (
                      <span className="text-xs font-normal text-slate-400">/{item.unit.code}</span>
                    ) : null}
                  </td>
                  {canReadCost && (
                    <td className="py-3 px-4 text-right text-slate-300 tabular-nums">
                      {item.purchase_cost ? `${item.currency} ${item.purchase_cost}` : '—'}
                    </td>
                  )}
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                        item.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-700/60 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onView(item)}
                        title="View details"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <Can permission={PERMISSIONS.PRODUCTS_UPDATE}>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          title="Edit product"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </Can>

                      {item.status === 'active' ? (
                        <Can permission={PERMISSIONS.PRODUCTS_ARCHIVE}>
                          <button
                            type="button"
                            onClick={() => onArchive(item)}
                            title="Archive product"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        </Can>
                      ) : (
                        <Can permission={PERMISSIONS.PRODUCTS_RESTORE}>
                          <button
                            type="button"
                            onClick={() => onRestore(item)}
                            title="Restore product"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                          >
                            <RotateCcw className="w-4 h-4" />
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

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <span>
          Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onFilterChange({ ...filters, page: pagination.page - 1 })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-800 bg-slate-950 disabled:opacity-40 hover:border-slate-700 text-slate-200"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onFilterChange({ ...filters, page: pagination.page + 1 })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-800 bg-slate-950 disabled:opacity-40 hover:border-slate-700 text-slate-200"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
