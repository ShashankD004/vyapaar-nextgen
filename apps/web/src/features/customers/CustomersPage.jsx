import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock
} from 'lucide-react';
import { useAuthorization } from '../access-control/index.js';
import { CustomerDashboard } from './CustomerDashboard.jsx';
import { CustomerList } from './CustomerList.jsx';
import { CreateCustomerModal } from './CreateCustomerModal.jsx';
import { EditCustomerModal } from './EditCustomerModal.jsx';
import { CustomerDetail } from './CustomerDetail.jsx';
import { toPaise } from './customerLedger.js';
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
  const { token: authToken, activeOrgId, orgsLoaded } = useAuth();
  const token = authToken || '';
  const organizationId = activeOrgId || '';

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
      const { balanceFilter, ...apiFilters } = filters;
      const apiBase = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000';
      const invHeaders = {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'x-organization-id': organizationId
      };

      const fetchAllInvoices = async () => {
        const firstRes = await fetch(`${apiBase}/api/v1/invoices?page=1&limit=100`, {
          headers: invHeaders
        });
        if (!firstRes.ok) {
          throw new Error(`Failed to fetch invoices for balance calculation (HTTP ${firstRes.status})`);
        }
        const firstJson = await firstRes.json();
        const items = Array.isArray(firstJson?.data)
          ? [...firstJson.data]
          : [...(firstJson?.data?.items || [])];
        const totalPages = Number(firstJson?.pagination?.totalPages || firstJson?.meta?.totalPages || 1);
        if (totalPages > 1) {
          const restPages = [];
          for (let p = 2; p <= totalPages; p += 1) {
            restPages.push(
              fetch(`${apiBase}/api/v1/invoices?page=${p}&limit=100`, { headers: invHeaders })
                .then((r) => (r.ok ? r.json() : { data: [] }))
            );
          }
          const restResults = await Promise.all(restPages);
          for (const pageJson of restResults) {
            const pageItems = Array.isArray(pageJson?.data)
              ? pageJson.data
              : pageJson?.data?.items || [];
            items.push(...pageItems);
          }
        }
        return items;
      };

      const [statsRes, listRes, rawInvoices] = await Promise.all([
        fetchCustomerDashboardStats(token, organizationId),
        fetchCustomers(apiFilters, token, organizationId),
        fetchAllInvoices()
      ]);

      const todayIso = new Date().toISOString().slice(0, 10);
      const byCust = new Map();

      for (const inv of rawInvoices) {
        const st = String(inv.status || '').toLowerCase();
        if (st === 'draft' || st === 'voided' || st === 'void' || st === 'cancelled') continue;
        const cid = String(inv.customer_id || '');
        if (!cid) continue;
        const duePaise =
          inv.balance_due !== undefined && inv.balance_due !== null
            ? toPaise(inv.balance_due)
            : toPaise(inv.grand_total ?? 0) - toPaise(inv.paid_amount ?? 0);
        const safeDue = duePaise > 0n ? duePaise : 0n;
        const isOverdue =
          (st === 'issued' || st === 'partially_paid' || st === 'overdue') &&
          safeDue > 0n &&
          Boolean(inv.due_date) &&
          String(inv.due_date).slice(0, 10) < todayIso;
        const cur = byCust.get(cid) || { outstandingPaise: 0n, overduePaise: 0n, hasOverdue: false };
        cur.outstandingPaise += safeDue;
        if (isOverdue) {
          cur.hasOverdue = true;
          cur.overduePaise += safeDue;
        }
        byCust.set(cid, cur);
      }

      let withOutstandingCount = 0;
      let withOverdueCount = 0;
      let totalOutstandingPaise = 0n;
      let totalOverduePaise = 0n;
      for (const v of byCust.values()) {
        if (v.outstandingPaise > 0n) withOutstandingCount += 1;
        if (v.hasOverdue) withOverdueCount += 1;
        totalOutstandingPaise += v.outstandingPaise;
        totalOverduePaise += v.overduePaise;
      }

      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const enriched = (listRes.data || []).map((c) => {
        const bal = byCust.get(String(c.id)) || {
          outstandingPaise: 0n,
          overduePaise: 0n,
          hasOverdue: false
        };
        return {
          ...c,
          outstandingPaise: bal.outstandingPaise,
          overduePaise: bal.overduePaise,
          hasOverdue: bal.hasOverdue
        };
      });

      const filteredCustomers = enriched.filter((c) => {
        if (balanceFilter === 'outstanding') return c.outstandingPaise > 0n;
        if (balanceFilter === 'overdue') return c.hasOverdue;
        if (balanceFilter === 'settled') return c.outstandingPaise === 0n;
        if (balanceFilter === 'recent') {
          return c.created_at && new Date(c.created_at).getTime() >= thirtyDaysAgo;
        }
        return true;
      });

      setStats({
        ...(statsRes.data || {}),
        withOutstandingCount,
        withOverdueCount,
        totalOutstandingPaise,
        totalOverduePaise
      });
      setCustomers(filteredCustomers);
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
          <h1 className="text-2xl font-heading font-bold text-[#111827]">Customers &amp; Digital Ledgers</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Manage your shop&apos;s individual customers, contact details, purchases, and running balances
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!selectedCustomerId && token && organizationId && (
            <button
              type="button"
              onClick={loadDirectory}
              className="p-2 rounded-xl border border-[#E4E2DC] bg-white hover:bg-[#FAF9F6] text-[#374151]"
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
              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
              : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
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

      {/* Main Content */}
      {!orgsLoaded ? (
        <div className="bg-white border border-[#E4E2DC] rounded-2xl p-12 text-center text-sm text-[#6B7280]">
          Loading shop context...
        </div>
      ) : !token || !organizationId ? (
        <div className="bg-white border border-[#E4E2DC] rounded-2xl p-12 text-center text-sm text-[#6B7280]">
          Set up or sign in to your shop to view and manage customers.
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
            <div className="flex items-center gap-2 text-xs text-[#6B7280] -mt-3">
              <Clock className="w-3.5 h-3.5 text-[#0D5C46]" />
              <span>
                Customers added in the last 30 days:{' '}
                <strong className="text-[#111827]">{stats.recent || 0}</strong>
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
