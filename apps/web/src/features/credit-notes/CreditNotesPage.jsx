import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, KeyRound, RefreshCw, Plus } from 'lucide-react';
import { Can, PERMISSIONS, useAuthorization } from '../access-control/index.js';
import { CreditNoteDashboard } from './CreditNoteDashboard.jsx';
import { CreditNoteList } from './CreditNoteList.jsx';
import { CreditNoteDetail } from './CreditNoteDetail.jsx';
import { CreateCreditNoteModal } from './CreateCreditNoteModal.jsx';
import { fetchCreditNoteStats, fetchCreditNotes } from '../../services/api.js';

export function CreditNotesPage() {
  const navigate = useNavigate();
  const { id: selectedId } = useParams();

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
  const [creditNotes, setCreditNotes] = useState([]);
  const [meta, setMeta] = useState({});
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [loading, setLoading] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    if (!token || !organizationId) return;
    setLoading(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        fetchCreditNoteStats(token, organizationId),
        fetchCreditNotes(filters, token, organizationId)
      ]);
      setStats(statsRes.data);
      setCreditNotes(listRes.data || []);
      setMeta(listRes.meta || {});
    } catch (err) {
      notify('error', err.message || 'Failed to load credit notes');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId, filters, notify]);

  useEffect(() => {
    if (token && organizationId && !selectedId) {
      loadData();
    }
  }, [token, organizationId, selectedId, loadData]);

  function handleSaveContext(e) {
    e.preventDefault();
    window.localStorage.setItem('vyapaar_token', token.trim());
    window.localStorage.setItem('vyapaar_org_id', organizationId.trim());
    setShowContextForm(false);
    auth.refresh();
    loadData();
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
          <h1 className="text-2xl font-bold text-white">Credit Notes &amp; Adjustments</h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue GST-compliant partial or full credit adjustments without mutating historical invoices.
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

          {!selectedId && (
            <>
              <button
                type="button"
                onClick={loadData}
                className="p-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <Can permission={PERMISSIONS.CREDIT_NOTES_CREATE}>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Credit Note</span>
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
              placeholder="Organization UUID"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
          >
            Apply Context
          </button>
        </form>
      )}

      {selectedId ? (
        <CreditNoteDetail
          creditNoteId={selectedId}
          token={token}
          organizationId={organizationId}
          onBack={() => navigate('/credit-notes')}
          onActionSuccess={(msg) => notify('success', msg)}
        />
      ) : (
        <>
          <CreditNoteDashboard stats={stats} />
          <CreditNoteList
            creditNotes={creditNotes}
            filters={filters}
            onFilterChange={setFilters}
            meta={meta}
            loading={loading}
            onView={(cn) => navigate(`/credit-notes/${cn.id}`)}
          />
        </>
      )}

      <CreateCreditNoteModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        token={token}
        organizationId={organizationId}
        onCreated={() => {
          notify('success', 'Credit note created');
          loadData();
        }}
      />
    </div>
  );
}
