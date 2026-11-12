import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  KeyRound,
  RefreshCw,
  Clock
} from 'lucide-react';
import { useAuthorization } from '../access-control/index.js';
import { CustomerDashboard } from './CustomerDashboard.jsx';
import { CustomerList } from './CustomerList.jsx';
import { CreateCustomerModal } from './CreateCustomerModal.jsx';
import { EditCustomerModal } from './EditCustomerModal.jsx';
import { CustomerDetail } from './CustomerDetail.jsx';
import {
  fetchCustomerDashboardStats,
  fetchCustomers,
  createCustomer,
  updateCustomer,
  archiveCustomer,
  restoreCustomer
} from '../../services/api.js';

export function CustomersPage() {
  const navigate = useNavigate();
  const { id: selectedCustomerId } = useParams();

  // Tenant & Authentication Session State
  const [token, setToken] = useState(() => window.localStorage.getItem('vyapaar_token') || '');
  const [organizationId, setOrganizationId] = useState(
    () => window.localStorage.getItem('vyapaar_org_id') || ''
  );
  const [showContextForm, setShowContextForm] = useState(() => !token || !organizationId);

  const auth = useAuthorization({
    token: token || null,
    organizationId: organizationId || null
  });

  // Data state
  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    sortBy: 'created_at',
    sortOrder: 'DESC'
  });
  const [loading, setLoading] = useState(false);

  // Modals & notifications
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const loadDirectory = useCallback(async () => {
    if (!token || !organizationId) return;
    setLoading(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        fetchCustomerDashboardStats(token, organizationId),
        fetchCustomers(filters, token, organizationId)
      ]);
      setStats(statsRes.data);
      setCustomers(listRes.data || []);
      setMeta(listRes.pagination || listRes.meta || {});
    } catch (err) {
      notify('error', err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId, filters, notify]);

  useEffect(() => {
    if (!selectedCustomerId) {
      loadDirectory();
    }
  }, [selectedCustomerId, loadDirectory]);

  const handleSaveContext = (e) => {
    e.preventDefault();
    window.localStorage.setItem('vyapaar_token', token.trim());
    window.localStorage.setItem('vyapaar_org_id', organizationId.trim());
    setToken(token.trim());
    setOrganizationId(organizationId.trim());
    setShowContextForm(false);
    notify('success', 'Authenticated tenant context applied');
  };

  const handleFilterChange = (partial) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  };

  const handleCreateCustomer = async (payload) => {
    const res = await createCustomer(payload, token, organizationId);
    notify('success', `Customer ${res.data.customer_code} created successfully`);
    await loadDirectory();
  };

  const handleUpdateCustomer = async (custId, payload) => {
    await updateCustomer(custId, payload, token, organizationId);
    notify('success', 'Customer profile updated');
    await loadDirectory();
  };

  const handleArchiveCustomer = async (cust) => {
    if (!window.confirm(`Archive customer "${cust.customer_name}" (${cust.customer_code})?`)) {
      return;
    }
    try {
      await archiveCustomer(cust.id, 'Archived via Customer Portal', token, organizationId);
      notify('success', `Customer ${cust.customer_code} archived`);
      if (selectedCustomerId) {
        navigate('/customers');
      } else {
        await loadDirectory();
      }
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleRestoreCustomer = async (cust) => {
    if (!window.confirm(`Restore archived customer "${cust.customer_name}"?`)) {
      return;
    }
    try {
      await restoreCustomer(cust.id, token, organizationId);
      notify('success', `Customer ${cust.customer_code} restored to active`);
      if (!selectedCustomerId) {
        await loadDirectory();
      } else {
        navigate('/customers');
      }
    } catch (err) {
      notify('error', err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Title + Tenant Context Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Customer Master Data</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Multi-tenant B2B &amp; individual customer registry, contacts, addresses, tags, and credit terms
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowContextForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-300"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>{token && organizationId ? 'Tenant Session Active' : 'Configure Session'}</span>
          </button>
          {!selectedCustomerId && token && organizationId && (
            <button
              type="button"
              onClick={loadDirectory}
              className="p-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300"
              title="Refresh customer data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Toast Feedback Banner */}
      {toast && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
              : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Session Context Drawer */}
      {showContextForm && (
        <form
          onSubmit={handleSaveContext}
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs"
        >
          <div className="font-semibold text-white">Authenticated Tenant Session Configuration</div>
          <p className="text-slate-400">
            Provide your Auth Service Bearer JWT and active Organization UUID to query live Customers APIs via the API Gateway.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Bearer Access Token (JWT)"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono"
            />
            <input
              type="text"
              required
              placeholder="Organization UUID (X-Organization-Id)"
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowContextForm(false)}
              className="px-3 py-1.5 text-slate-400"
            >
              Dismiss
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl font-medium"
            >
              Apply Session Context
            </button>
          </div>
        </form>
      )}

      {/* Main Content */}
      {!token || !organizationId ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-400">
          Configure an authenticated session context above to view and manage organization customers.
        </div>
      ) : selectedCustomerId ? (
        <CustomerDetail
          customerId={selectedCustomerId}
          token={token}
          organizationId={organizationId}
          auth={auth}
          onBack={() => navigate('/customers')}
          onEditCustomer={(cust) => setEditingCustomer(cust)}
          onArchiveCustomer={handleArchiveCustomer}
          onRestoreCustomer={handleRestoreCustomer}
          onNotify={notify}
        />
      ) : (
        <>
          <CustomerDashboard stats={stats} onFilterChange={handleFilterChange} />
          {stats && (
            <div className="flex items-center gap-2 text-xs text-slate-400 -mt-3">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              <span>
                Customers added in the last 30 days:{' '}
                <strong className="text-white">{stats.recent || 0}</strong>
              </span>
            </div>
          )}
          <CustomerList
            customers={customers}
            meta={meta}
            filters={filters}
            auth={auth}
            loading={loading}
            onFilterChange={handleFilterChange}
            onOpenCreate={() => setIsCreateOpen(true)}
            onSelectCustomer={(id) => navigate(`/customers/${id}`)}
            onEditCustomer={(cust) => setEditingCustomer(cust)}
            onArchiveCustomer={handleArchiveCustomer}
            onRestoreCustomer={handleRestoreCustomer}
          />
        </>
      )}

      <CreateCustomerModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateCustomer}
        token={token}
        organizationId={organizationId}
      />

      <EditCustomerModal
        isOpen={Boolean(editingCustomer)}
        customer={editingCustomer}
        onClose={() => setEditingCustomer(null)}
        onSubmit={handleUpdateCustomer}
      />
    </div>
  );
}
