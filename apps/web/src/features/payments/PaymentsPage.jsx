import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, RefreshCw, KeyRound, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Can, PERMISSIONS, useAuthorization } from '../access-control/index.js';
import { PaymentDashboard } from './PaymentDashboard.jsx';
import { PaymentList } from './PaymentList.jsx';
import { RecordPaymentModal } from './RecordPaymentModal.jsx';
import { AllocatePaymentModal } from './AllocatePaymentModal.jsx';
import { PaymentDetail } from './PaymentDetail.jsx';
import { PaymentReceiptModal } from './PaymentReceiptModal.jsx';
import {
  fetchPayments,
  fetchPaymentById,
  fetchPaymentSummary,
  recordPayment,
  allocatePayment,
  reversePaymentAllocation,
  reversePayment,
  refundPayment,
  fetchPaymentReceipt,
  fetchCustomers,
  fetchInvoices
} from '../../services/api.js';

export function PaymentsPage() {
  const navigate = useNavigate();
  const { id: selectedPaymentId } = useParams();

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
  const [payments, setPayments] = useState([]);
  const [meta, setMeta] = useState({});
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [filters, setFilters] = useState({ page: 1, limit: 20 });
  const [loading, setLoading] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [allocatingPayment, setAllocatingPayment] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  const [notification, setNotification] = useState(null);

  const showNotification = useCallback((message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    if (!token || !organizationId) return;
    try {
      setLoading(true);
      const [summaryRes, paymentsRes, custRes, invRes] = await Promise.allSettled([
        fetchPaymentSummary(token, organizationId),
        fetchPayments(filters, token, organizationId),
        fetchCustomers({ limit: 100 }, token, organizationId),
        fetchInvoices({ status: 'issued' }, token, organizationId)
      ]);

      if (summaryRes.status === 'fulfilled') setStats(summaryRes.value.data || summaryRes.value);
      if (paymentsRes.status === 'fulfilled') {
        const body = paymentsRes.value;
        setPayments(body.data || []);
        setMeta(body.meta || {});
      }
      if (custRes.status === 'fulfilled') setCustomers(custRes.value.data || []);
      if (invRes.status === 'fulfilled') setInvoices(invRes.value.data || []);
    } catch (err) {
      showNotification(err.message || 'Failed to load payments data', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId, filters, showNotification]);

  const loadSinglePayment = useCallback(
    async (id) => {
      if (!token || !organizationId || !id) return;
      try {
        setLoading(true);
        const res = await fetchPaymentById(id, token, organizationId);
        setSelectedPayment(res.data || res);
      } catch (err) {
        showNotification(err.message || 'Failed to load payment detail', 'error');
        navigate('/payments');
      } finally {
        setLoading(false);
      }
    },
    [token, organizationId, navigate, showNotification]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedPaymentId) {
      loadSinglePayment(selectedPaymentId);
    } else {
      setSelectedPayment(null);
    }
  }, [selectedPaymentId, loadSinglePayment]);

  function handleSaveContext(e) {
    e.preventDefault();
    window.localStorage.setItem('vyapaar_token', token.trim());
    window.localStorage.setItem('vyapaar_org_id', organizationId.trim());
    setShowContextForm(false);
    loadData();
  }

  async function handleRecordSubmit(payload) {
    const res = await recordPayment(payload, null, token, organizationId);
    showNotification('Payment recorded successfully!');
    loadData();
    return res;
  }

  async function handleAllocateSubmit(paymentId, payload) {
    const res = await allocatePayment(paymentId, payload, token, organizationId);
    showNotification('Payment allocated successfully!');
    if (selectedPaymentId) {
      loadSinglePayment(selectedPaymentId);
    }
    loadData();
    return res;
  }

  async function handleReverseAllocation(allocationId, payload) {
    await reversePaymentAllocation(allocationId, payload, token, organizationId);
    showNotification('Allocation reversed successfully!');
    if (selectedPaymentId) {
      loadSinglePayment(selectedPaymentId);
    }
    loadData();
  }

  async function handleReversePayment(paymentId, payload) {
    await reversePayment(paymentId, payload, token, organizationId);
    showNotification('Payment reversed successfully!');
    if (selectedPaymentId) {
      loadSinglePayment(selectedPaymentId);
    }
    loadData();
  }

  async function handleRefund(paymentId, payload) {
    await refundPayment(paymentId, payload, token, organizationId);
    showNotification('Refund processed successfully!');
    if (selectedPaymentId) {
      loadSinglePayment(selectedPaymentId);
    }
    loadData();
  }

  async function handleViewReceipt(paymentId) {
    try {
      const res = await fetchPaymentReceipt(paymentId, token, organizationId);
      setReceiptData(res.data || res);
    } catch (err) {
      showNotification(err.message || 'Failed to load receipt', 'error');
    }
  }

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

  const resolvedPayments = useMemo(
    () =>
      payments.map((p) => ({
        ...p,
        customer_name: p.customer_name || customerNameById.get(p.customer_id) || p.customer_name_snapshot
      })),
    [payments, customerNameById]
  );

  const resolvedSelectedPayment = useMemo(() => {
    if (!selectedPayment) return null;
    return {
      ...selectedPayment,
      customer_name:
        selectedPayment.customer_name ||
        customerNameById.get(selectedPayment.customer_id) ||
        selectedPayment.customer_name_snapshot
    };
  }, [selectedPayment, customerNameById]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-2xl flex items-center gap-3 border text-sm animate-in slide-in-from-top-2 duration-200 ${
            notification.type === 'error'
              ? 'bg-rose-950/90 text-rose-200 border-rose-800'
              : 'bg-emerald-950/90 text-emerald-200 border-emerald-800'
          }`}
        >
          {notification.type === 'error' ? (
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Payments & Collections</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manual payment recording, multi-invoice settlement, controlled reversals, and refunds
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowContextForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{showContextForm ? 'Hide Token' : 'Tenant Context'}</span>
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-colors disabled:opacity-40"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <Can permission={[PERMISSIONS.PAYMENTS_RECORD, PERMISSIONS.PAYMENTS_CREATE]} auth={auth}>
            <button
              onClick={() => setIsRecordModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-lg text-sm font-semibold transition-colors shadow-lg shadow-sky-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Record Payment</span>
            </button>
          </Can>
        </div>
      </div>

      {/* Context Config Form */}
      {showContextForm && (
        <form onSubmit={handleSaveContext} className="mb-6 p-4 rounded-xl border border-slate-800 bg-slate-900/90 text-xs text-slate-300 space-y-3">
          <p className="font-semibold text-white">Active Tenant & Authorization Context</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">JWT Bearer Token</label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste Bearer JWT token..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">X-Organization-Id (UUID)</label>
              <input
                type="text"
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-medium"
            >
              Apply Context
            </button>
          </div>
        </form>
      )}

      {/* Main View Router: Detail or List */}
      {resolvedSelectedPayment ? (
        <PaymentDetail
          payment={resolvedSelectedPayment}
          auth={auth}
          onBack={() => navigate('/payments')}
          onAllocate={(p) => setAllocatingPayment(p)}
          onReverseAllocation={handleReverseAllocation}
          onReversePayment={handleReversePayment}
          onRefund={handleRefund}
          onViewReceipt={handleViewReceipt}
        />
      ) : (
        <>
          <PaymentDashboard stats={stats} />
          <PaymentList
            payments={resolvedPayments}
            loading={loading}
            filters={filters}
            onFilterChange={(newFilters) => setFilters((prev) => ({ ...prev, ...newFilters }))}
            meta={meta}
            auth={auth}
            onSelectPayment={(id) => navigate(`/payments/${id}`)}
            onAllocatePayment={(p) => setAllocatingPayment(p)}
            onViewReceipt={handleViewReceipt}
          />
        </>
      )}

      {/* Record Payment Modal */}
      <RecordPaymentModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        onSubmit={handleRecordSubmit}
        customers={customers}
        invoices={invoices}
      />

      {/* Allocate Payment Modal */}
      <AllocatePaymentModal
        isOpen={Boolean(allocatingPayment)}
        onClose={() => setAllocatingPayment(null)}
        payment={allocatingPayment}
        invoices={invoices}
        onSubmit={handleAllocateSubmit}
      />

      {/* Receipt Modal */}
      <PaymentReceiptModal
        isOpen={Boolean(receiptData)}
        onClose={() => setReceiptData(null)}
        receipt={receiptData}
      />
    </div>
  );
}
