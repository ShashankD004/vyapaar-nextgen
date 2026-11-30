import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  KeyRound,
  RefreshCw,
  Plus,
  FolderTree,
  Scale,
  Upload,
  Download
} from 'lucide-react';
import { Can, PERMISSIONS, useAuthorization } from '../access-control/index.js';
import { ProductDashboard } from './ProductDashboard.jsx';
import { ProductList } from './ProductList.jsx';
import { CreateProductModal } from './CreateProductModal.jsx';
import { EditProductModal } from './EditProductModal.jsx';
import { ProductDetail } from './ProductDetail.jsx';
import { ProductImportModal } from './ProductImportModal.jsx';
import { CategoryManagerModal } from './CategoryManagerModal.jsx';
import { UnitTaxManagerModal } from './UnitTaxManagerModal.jsx';
import {
  fetchProductStats,
  fetchProducts,
  createProduct,
  updateProduct,
  archiveProduct,
  restoreProduct,
  fetchProductCategories,
  createProductCategory,
  deleteProductCategory,
  fetchProductUnits,
  createProductUnit,
  fetchProductTaxCategories,
  createProductTaxCategory,
  exportProducts
} from '../../services/api.js';

export function ProductsPage() {
  const navigate = useNavigate();
  const { id: selectedProductId } = useParams();

  const [token, setToken] = useState(() => window.localStorage.getItem('vyapaar_token') || '');
  const [organizationId, setOrganizationId] = useState(
    () => window.localStorage.getItem('vyapaar_org_id') || ''
  );
  const [showContextForm, setShowContextForm] = useState(() => !token || !organizationId);

  const auth = useAuthorization({
    token: token || null,
    organizationId: organizationId || null
  });

  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({});
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [taxCategories, setTaxCategories] = useState([]);

  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    sortBy: 'created_at',
    sortOrder: 'DESC'
  });
  const [loading, setLoading] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isUnitsTaxOpen, setIsUnitsTaxOpen] = useState(false);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const canFn = typeof auth.can === 'function' ? auth.can : auth.hasPermission;
  const canReadCost = canFn(PERMISSIONS.PRODUCTS_COST_READ);
  const canEditCost = canFn(PERMISSIONS.PRODUCTS_COST_UPDATE);
  const canEditPrice = canFn(PERMISSIONS.PRODUCTS_PRICE_UPDATE);
  const canReadPriceHistory = canFn(PERMISSIONS.PRODUCTS_PRICE_READ);
  const canReadActivity = canFn(PERMISSIONS.PRODUCTS_ACTIVITY_READ);

  const loadCatalog = useCallback(async () => {
    if (!token || !organizationId) return;
    setLoading(true);
    try {
      const [statsRes, listRes, catRes, unitRes, taxRes] = await Promise.all([
        fetchProductStats(token, organizationId),
        fetchProducts(filters, token, organizationId),
        fetchProductCategories(token, organizationId).catch(() => ({ data: [] })),
        fetchProductUnits(token, organizationId).catch(() => ({ data: [] })),
        fetchProductTaxCategories(token, organizationId).catch(() => ({ data: [] }))
      ]);
      setStats(statsRes.data);
      setProducts(listRes.data || []);
      setMeta(listRes.meta || {});
      setCategories(catRes.data || []);
      setUnits(unitRes.data || []);
      setTaxCategories(taxRes.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load products catalog');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId, filters, notify]);

  useEffect(() => {
    if (token && organizationId && !selectedProductId) {
      loadCatalog();
    }
  }, [token, organizationId, selectedProductId, loadCatalog]);

  function handleSaveContext(e) {
    e.preventDefault();
    window.localStorage.setItem('vyapaar_token', token.trim());
    window.localStorage.setItem('vyapaar_org_id', organizationId.trim());
    setShowContextForm(false);
    auth.refresh();
    loadCatalog();
  }

  async function handleCreateProduct(payload) {
    await createProduct(payload, token, organizationId);
    notify('success', 'Catalog item created');
    await loadCatalog();
  }

  async function handleUpdateProduct(id, payload) {
    await updateProduct(id, payload, token, organizationId);
    notify('success', 'Catalog item updated');
    setDetailRefreshKey((k) => k + 1);
    await loadCatalog();
  }

  async function handleArchiveProduct(item) {
    try {
      await archiveProduct(item.id, token, organizationId);
      notify('success', `Archived ${item.sku}`);
      if (!selectedProductId) await loadCatalog();
    } catch (err) {
      notify('error', err.message || 'Failed to archive product');
    }
  }

  async function handleRestoreProduct(item) {
    try {
      await restoreProduct(item.id, token, organizationId);
      notify('success', `Restored ${item.sku}`);
      if (!selectedProductId) await loadCatalog();
    } catch (err) {
      notify('error', err.message || 'Failed to restore product');
    }
  }

  async function handleExport(format = 'csv') {
    try {
      const res = await exportProducts(filters, format, token, organizationId);
      if (format === 'csv') {
        const csvText = typeof res.data === 'string' ? res.data : String(res.data || '');
        const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', res.filename || `products-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], {
          type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', res.filename || `products-${Date.now()}.json`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
      notify('success', `Exported ${res.count ?? 'catalog'} items successfully`);
    } catch (err) {
      notify('error', err.message || 'Failed to export products');
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-lg border shadow-lg text-sm ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Product &amp; Service Catalogue</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage SKUs, GST/HSN classification, pricing history, units, and categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowContextForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>Tenant Context</span>
          </button>

          {!selectedProductId && (
            <>
              <Can permission={PERMISSIONS.PRODUCTS_CATEGORIES_READ}>
                <button
                  type="button"
                  onClick={() => setIsCategoriesOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <FolderTree className="w-3.5 h-3.5 text-amber-400" />
                  <span>Categories</span>
                </button>
              </Can>

              <Can permission={PERMISSIONS.PRODUCTS_UNITS_READ}>
                <button
                  type="button"
                  onClick={() => setIsUnitsTaxOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <Scale className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Units &amp; Tax</span>
                </button>
              </Can>

              <button
                type="button"
                onClick={loadCatalog}
                className="p-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                title="Refresh catalog"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                title="Export catalog items as CSV"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>Export</span>
              </button>

              <Can permission={PERMISSIONS.PRODUCTS_CREATE}>
                <button
                  type="button"
                  onClick={() => setIsImportOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Import</span>
                </button>
              </Can>

              <Can permission={PERMISSIONS.PRODUCTS_CREATE}>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Item</span>
                </button>
              </Can>
            </>
          )}
        </div>
      </div>

      {/* Session Context Drawer */}
      {showContextForm && (
        <form
          onSubmit={handleSaveContext}
          className="mb-6 p-4 rounded-xl border border-slate-800 bg-slate-900/80 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-xs text-slate-400 mb-1">Bearer Access Token</label>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste JWT access token"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Organization ID (UUID)</label>
            <input
              type="text"
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              placeholder="x-organization-id UUID"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
          >
            Connect Tenant Context
          </button>
        </form>
      )}

      {selectedProductId ? (
        <ProductDetail
          productId={selectedProductId}
          token={token}
          organizationId={organizationId}
          canReadCost={canReadCost}
          canReadPriceHistory={canReadPriceHistory}
          canReadActivity={canReadActivity}
          refreshKey={detailRefreshKey}
          onBack={() => navigate('/products')}
          onEdit={(item) => setEditingProduct(item)}
          onArchive={handleArchiveProduct}
          onRestore={handleRestoreProduct}
        />
      ) : (
        <>
          <ProductDashboard stats={stats} />
          <ProductList
            products={products}
            categories={categories}
            filters={filters}
            onFilterChange={setFilters}
            meta={meta}
            loading={loading}
            canReadCost={canReadCost}
            onView={(item) => navigate(`/products/${item.id}`)}
            onEdit={(item) => setEditingProduct(item)}
            onArchive={handleArchiveProduct}
            onRestore={handleRestoreProduct}
          />
        </>
      )}

      <CreateProductModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateProduct}
        categories={categories}
        units={units}
        taxCategories={taxCategories}
        canEditCost={canEditCost}
        token={token}
        organizationId={organizationId}
      />

      <EditProductModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onSubmit={handleUpdateProduct}
        categories={categories}
        units={units}
        taxCategories={taxCategories}
        canEditPrice={canEditPrice}
        canEditCost={canEditCost}
      />

      <CategoryManagerModal
        isOpen={isCategoriesOpen}
        onClose={() => setIsCategoriesOpen(false)}
        categories={categories}
        onCreateCategory={async (data) => {
          await createProductCategory(data, token, organizationId);
          notify('success', 'Category created');
          await loadCatalog();
        }}
        onDeleteCategory={async (id) => {
          await deleteProductCategory(id, token, organizationId);
          notify('success', 'Category deleted');
          await loadCatalog();
        }}
      />

      <UnitTaxManagerModal
        isOpen={isUnitsTaxOpen}
        onClose={() => setIsUnitsTaxOpen(false)}
        units={units}
        taxCategories={taxCategories}
        onCreateUnit={async (data) => {
          await createProductUnit(data, token, organizationId);
          notify('success', 'Custom unit created');
          await loadCatalog();
        }}
        onCreateTaxCategory={async (data) => {
          await createProductTaxCategory(data, token, organizationId);
          notify('success', 'Custom tax slab created');
          await loadCatalog();
        }}
      />

      <ProductImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        token={token}
        organizationId={organizationId}
        onSuccess={async () => {
          notify('success', 'Bulk catalog import processed');
          await loadCatalog();
        }}
      />
    </div>
  );
}
