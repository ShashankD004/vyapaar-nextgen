import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, KeyRound, RefreshCw, Plus, Hash } from 'lucide-react';
import { Can, PERMISSIONS, useAuthorization } from '../access-control/index.js';
import { InvoiceDashboard } from './InvoiceDashboard.jsx';
import { InvoiceList } from './InvoiceList.jsx';
import { InvoiceDraftModal } from './InvoiceDraftModal.jsx';
import { InvoiceDetail } from './InvoiceDetail.jsx';
import { InvoicePreviewModal } from './InvoicePreviewModal.jsx';
import { InvoiceNumberingModal } from './InvoiceNumberingModal.jsx';
import {
  fetchInvoiceStats,
  fetchInvoices,
  createInvoiceDraft,
  updateInvoiceDraft,
  deleteInvoiceDraft,
  previewInvoice,
  issueInvoice,
  voidInvoice,
  reviseInvoice,
  downloadInvoicePdf,
  fetchInvoiceNumberingConfig,
  updateInvoiceNumberingConfig,
  fetchCustomers,
  fetchProducts
} from '../../services/api.js';

export function InvoicesPage() {
  const navigate = useNavigate();
  const { id: selectedInvoiceId } = useParams();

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
  const [invoices, setInvoices] = useState([]);
  const [meta, setMeta] = useState({});
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    sortBy: 'created_at',
    sortOrder: 'DESC'
  });
  const [loading, setLoading] = useState(false);

  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [isNumberingOpen, setIsNumberingOpen] = useState(false);
  const [numberingConfig, setNumberingConfig] = useState(null);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!token || !organizationId) return;
    setLoading(true);
    try {
      const [statsRes, listRes, custRes, prodRes] = await Promise.all([
        fetchInvoiceStats(token, organizationId),
        fetchInvoices(filters, token, organizationId),
        fetchCustomers({ limit: 100 }, token, organizationId).catch(() => ({ data: [] })),
        fetchProducts({ limit: 100 }, token, organizationId).catch(() => ({ data: [] }))
      ]);
      setStats(statsRes.data);
      setInvoices(listRes.data || []);
      setMeta(listRes.meta || {});
      setCustomers(custRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId, filters, notify]);

  useEffect(() => {
    if (token && organizationId && !selectedInvoiceId) {
      loadWorkspace();
    }
  }, [token, organizationId, selectedInvoiceId, loadWorkspace]);

  const customerNameById = useMemo(() => {
    const map = new Map();
    for (const c of customers) {
      const name = c.customer_name || c.display_name;
      if (c.id && name) {
        map.set(c.id, name);
      }
    }
    return map;
  }, [customers]);

  const resolvedInvoices = useMemo(
    () =>
      invoices.map((inv) => ({
        ...inv,
        customer_name: customerNameById.get(inv.customer_id) || inv.customer_name
      })),
    [invoices, customerNameById]
  );

  function handleSaveContext(e) {
    e.preventDefault();
    window.localStorage.setItem('vyapaar_token', token.trim());
    window.localStorage.setItem('vyapaar_org_id', organizationId.trim());
    setShowContextForm(false);
    auth.refresh();
    loadWorkspace();
  }

  async function handleSaveDraft(payload, draftId) {
    if (draftId) {
      await updateInvoiceDraft(draftId, payload, token, organizationId);
      notify('success', 'Invoice draft updated');
      setDetailRefreshKey((k) => k + 1);
    } else {
      await createInvoiceDraft(payload, token, organizationId);
      notify('success', 'Invoice draft created');
    }
    await loadWorkspace();
  }

  async function handleIssue(inv) {
    try {
      const res = await issueInvoice(inv.id, token, organizationId);
      notify('success', `Issued invoice ${res.data.invoice_number}`);
      if (!selectedInvoiceId) await loadWorkspace();
    } catch (err) {
      notify('error', err.message || 'Failed to issue invoice');
    }
  }

  async function handleVoid(inv, reason) {
    try {
      await voidInvoice(inv.id, reason, token, organizationId);
      notify('success', 'Invoice voided');
      if (!selectedInvoiceId) await loadWorkspace();
    } catch (err) {
      notify('error', err.message || 'Failed to void invoice');
    }
  }

  async function handleRevise(inv) {
    try {
      const res = await reviseInvoice(inv.id, token, organizationId);
      notify('success', `Created revision draft ${res.data.draft_reference}`);
      navigate(`/invoices/${res.data.id}`);
    } catch (err) {
      notify('error', err.message || 'Failed to create revision draft');
    }
  }

  async function handleDownloadPdf(inv) {
    try {
      const blob = await downloadInvoicePdf(inv.id, token, organizationId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${inv.invoice_number || inv.draft_reference}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      notify('error', err.message || 'PDF download failed');
    }
  }

  async function handlePreview(inv) {
    try {
      const res = await previewInvoice(inv.id, token, organizationId);
      setPreviewData(res.data);
    } catch (err) {
      notify('error', err.message || 'Failed to load invoice preview');
    }
  }

  async function handleDeleteDraft(inv) {
    try {
      await deleteInvoiceDraft(inv.id, token, organizationId);
      notify('success', `Deleted draft ${inv.draft_reference}`);
      if (selectedInvoiceId) {
        navigate('/invoices');
      } else {
        await loadWorkspace();
      }
    } catch (err) {
      notify('error', err.message || 'Failed to delete draft');
    }
  }

  async function handleOpenNumbering() {
    try {
      const res = await fetchInvoiceNumberingConfig(token, organizationId);
      setNumberingConfig(res.data);
      setIsNumberingOpen(true);
    } catch (err) {
      notify('error', err.message || 'Failed to load numbering settings');
    }
  }

  async function handleSaveNumbering(payload) {
    const res = await updateInvoiceNumberingConfig(payload, token, organizationId);
    setNumberingConfig(res.data);
    notify('success', 'Invoice numbering settings updated');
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

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Invoices &amp; Billing</h1>
          <p className="text-sm text-slate-400 mt-1">
            Create GST-compliant customer invoices, issue sequential tax invoices with immutable snapshots, and track outstanding balances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowContextForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>Tenant Context</span>
          </button>

          {!selectedInvoiceId && (
            <>
              <Can permission={PERMISSIONS.INVOICES_MANAGE_NUMBERING} auth={auth}>
                <button
                  type="button"
                  onClick={handleOpenNumbering}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <Hash className="w-3.5 h-3.5 text-amber-400" />
                  <span>Numbering</span>
                </button>
              </Can>

              <button
                type="button"
                onClick={loadWorkspace}
                className="p-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                title="Refresh invoices"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              <Can permission={PERMISSIONS.INVOICES_CREATE} auth={auth}>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDraft(null);
                    setIsDraftModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Invoice Draft</span>
                </button>
              </Can>
            </>
          )}
        </div>
      </div>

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

      {selectedInvoiceId ? (
        <InvoiceDetail
          invoiceId={selectedInvoiceId}
          token={token}
          organizationId={organizationId}
          auth={auth}
          refreshKey={detailRefreshKey}
          onBack={() => navigate('/invoices')}
          onEditDraft={(inv) => {
            setEditingDraft(inv);
            setIsDraftModalOpen(true);
          }}
          onPreview={handlePreview}
          onDeleteDraft={handleDeleteDraft}
          onIssue={handleIssue}
          onVoid={handleVoid}
          onRevise={handleRevise}
          onDownloadPdf={handleDownloadPdf}
        />
      ) : (
        <>
          <InvoiceDashboard stats={stats} />
          <InvoiceList
            invoices={resolvedInvoices}
            customers={customers}
            filters={filters}
            onFilterChange={setFilters}
            meta={meta}
            loading={loading}
            auth={auth}
            onView={(inv) => navigate(`/invoices/${inv.id}`)}
            onPreview={handlePreview}
            onIssue={handleIssue}
            onDeleteDraft={handleDeleteDraft}
            onDownloadPdf={handleDownloadPdf}
          />
        </>
      )}

      <InvoiceDraftModal
        isOpen={isDraftModalOpen}
        editingInvoice={editingDraft}
        customers={customers}
        products={products}
        onClose={() => setIsDraftModalOpen(false)}
        onSubmit={handleSaveDraft}
      />

      <InvoicePreviewModal
        previewData={previewData}
        onClose={() => setPreviewData(null)}
      />

      <InvoiceNumberingModal
        isOpen={isNumberingOpen}
        config={numberingConfig}
        onClose={() => setIsNumberingOpen(false)}
        onSave={handleSaveNumbering}
      />
    </div>
  );
}
