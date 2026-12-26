import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  AlertCircle,
  Clock,
  CheckCircle2,
  Users,
  Settings,
  Scale
} from 'lucide-react';
import { CollectionsDashboard } from './CollectionsDashboard.jsx';
import { CreateCaseModal } from './CreateCaseModal.jsx';
import { CaseDetailModal } from './CaseDetailModal.jsx';
import { PromiseModal } from './PromiseModal.jsx';
import { DisputeModal } from './DisputeModal.jsx';
import { TaskModal } from './TaskModal.jsx';
import {
  fetchCollectionsDashboard,
  fetchCollectionCases,
  fetchReceivablesAging,
  createCollectionCase,
  assignCollectorToCase,
  updateCaseStatus,
  updateCasePriority,
  closeCollectionCase,
  logCaseActivity,
  fetchCollectionTasks,
  createCollectionTask,
  completeCollectionTask,
  fetchPaymentPromises,
  createPaymentPromise,
  fetchCollectionDisputes,
  createCollectionDispute,
  resolveCollectionDispute,
  fetchCollectionRules,
  createCollectionRule,
  executeCollectionRule,
  fetchCustomers,
  fetchInvoices
} from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function CollectionsPage() {
  const [activeTab, setActiveTab] = useState('cases');
  const [dashboardData, setDashboardData] = useState(null);
  const [cases, setCases] = useState([]);
  const [agingData, setAgingData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [promises, setPromises] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [rules, setRules] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Modals state
  const [isCreateCaseOpen, setIsCreateCaseOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [isPromiseModalOpen, setIsPromiseModalOpen] = useState(false);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  const { token: authToken, activeOrgId } = useAuth();
  const token = authToken || '';
  const organizationId = activeOrgId || '';

  const loadData = async () => {
    if (!token || !organizationId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const [dashRes, casesRes, agingRes, tasksRes, promisesRes, disputesRes, rulesRes] = await Promise.all([
        fetchCollectionsDashboard(token, organizationId).catch(() => ({ data: null })),
        fetchCollectionCases({ search, status: statusFilter, priority: priorityFilter }, token, organizationId).catch(() => ({ data: [] })),
        fetchReceivablesAging({}, token, organizationId).catch(() => ({ data: null })),
        fetchCollectionTasks({}, token, organizationId).catch(() => ({ data: [] })),
        fetchPaymentPromises({}, token, organizationId).catch(() => ({ data: [] })),
        fetchCollectionDisputes({}, token, organizationId).catch(() => ({ data: [] })),
        fetchCollectionRules({}, token, organizationId).catch(() => ({ data: [] }))
      ]);

      setDashboardData(dashRes?.data || null);
      setCases(casesRes?.data || []);
      setAgingData(agingRes?.data || null);
      setTasks(tasksRes?.data || []);
      setPromises(promisesRes?.data || []);
      setDisputes(disputesRes?.data || []);
      setRules(rulesRes?.data || []);

      // Preload customers and invoices for modal selection
      const [custRes, invRes] = await Promise.all([
        fetchCustomers({ limit: 100 }, token, organizationId).catch(() => ({ data: [] })),
        fetchInvoices({ limit: 100 }, token, organizationId).catch(() => ({ data: [] }))
      ]);
      setCustomers(custRes?.data?.customers || custRes?.data || []);
      setInvoices(invRes?.data?.invoices || invRes?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load collections data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, statusFilter, priorityFilter, token, organizationId]);

  const customerNameById = React.useMemo(() => {
    const map = new Map();
    for (const c of customers) {
      const name = c.customer_name || c.display_name;
      if (c.id && name) map.set(c.id, name);
    }
    return map;
  }, [customers]);

  const handleCreateCase = async (formData) => {
    await createCollectionCase(formData, token, organizationId);
    await loadData();
  };

  const handleAssignCollector = async (formData) => {
    if (!selectedCase) return;
    await assignCollectorToCase(selectedCase.id, formData, token, organizationId);
    await loadData();
    setIsCreateCaseOpen(false);
    setSelectedCase(null);
  };

  const handleCloseCase = async (reason) => {
    if (!selectedCase) return;
    await closeCollectionCase(selectedCase.id, { reason }, token, organizationId);
    await loadData();
    setSelectedCase(null);
  };

  const handleLogActivity = async (formData) => {
    if (!selectedCase) return;
    await logCaseActivity(selectedCase.id, formData, token, organizationId);
    await loadData();
  };

  const handleRecordPromise = async (formData) => {
    await createPaymentPromise(formData, token, organizationId);
    await loadData();
  };

  const handleCreateDispute = async (formData) => {
    await createCollectionDispute(formData, token, organizationId);
    await loadData();
  };

  const handleCreateTask = async (formData) => {
    await createCollectionTask(formData, token, organizationId);
    await loadData();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-sky-500/10 text-sky-400 rounded-lg">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Receivables Recovery & Collections</h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Intelligent cash recovery workflows, explainable case prioritization, and promise-to-pay tracking
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors border border-slate-700"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsCreateCaseOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Open Collection Case</span>
          </button>
        </div>
      </div>

      {/* Main Dashboard KPIs */}
      <CollectionsDashboard dashboardData={dashboardData} onSelectTab={(tab) => setActiveTab(tab)} />

      {/* Main Tabs Navigation */}
      <div className="flex border-b border-slate-800 text-sm font-medium text-slate-400">
        <button
          onClick={() => setActiveTab('cases')}
          className={`py-3 px-4 border-b-2 transition-colors ${
            activeTab === 'cases' ? 'border-sky-500 text-sky-400 font-semibold' : 'border-transparent hover:text-white'
          }`}
        >
          Recovery Cases ({cases.length})
        </button>
        <button
          onClick={() => setActiveTab('aging')}
          className={`py-3 px-4 border-b-2 transition-colors ${
            activeTab === 'aging' ? 'border-sky-500 text-sky-400 font-semibold' : 'border-transparent hover:text-white'
          }`}
        >
          Aging Ledger
        </button>
        <button
          onClick={() => setActiveTab('promises')}
          className={`py-3 px-4 border-b-2 transition-colors ${
            activeTab === 'promises' ? 'border-sky-500 text-sky-400 font-semibold' : 'border-transparent hover:text-white'
          }`}
        >
          Promises-to-Pay ({promises.length})
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`py-3 px-4 border-b-2 transition-colors ${
            activeTab === 'tasks' ? 'border-sky-500 text-sky-400 font-semibold' : 'border-transparent hover:text-white'
          }`}
        >
          Tasks ({tasks.length})
        </button>
        <button
          onClick={() => setActiveTab('disputes')}
          className={`py-3 px-4 border-b-2 transition-colors ${
            activeTab === 'disputes' ? 'border-sky-500 text-sky-400 font-semibold' : 'border-transparent hover:text-white'
          }`}
        >
          Disputes ({disputes.length})
        </button>
        <button
          onClick={() => setActiveTab('rules')}
          className={`py-3 px-4 border-b-2 transition-colors ${
            activeTab === 'rules' ? 'border-sky-500 text-sky-400 font-semibold' : 'border-transparent hover:text-white'
          }`}
        >
          Automated Rules ({rules.length})
        </button>
      </div>

      {/* Tab 1: Recovery Cases */}
      {activeTab === 'cases' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search by case reference or collector..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="open">Open</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="promise_received">Promise Received</option>
                <option value="disputed">Disputed</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="">All Priorities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Cases Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Case Reference</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Outstanding</th>
                  <th className="py-3 px-4">Priority & Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Collector</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {cases.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-500">
                      No collection cases found. Click "Open Collection Case" to start recovery.
                    </td>
                  </tr>
                ) : (
                  cases.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCase(c)}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-white">{c.case_reference}</td>
                      <td className="py-3 px-4 text-slate-200 font-medium">
                        {customerNameById.get(c.customer_id) || c.customer_name || `${c.customer_id.slice(0, 8)}...`}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">₹{c.outstanding_amount_snapshot}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          c.priority === 'critical' ? 'bg-rose-500/15 text-rose-400' :
                          c.priority === 'high' ? 'bg-orange-500/15 text-orange-400' :
                          'bg-slate-800 text-slate-300'
                        }`}>
                          {c.priority} ({c.priority_score})
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase bg-slate-800 text-slate-300">
                          {c.case_status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{c.assigned_collector_name || 'Unassigned'}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCase(c);
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded text-xs font-medium"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Receivables Aging */}
      {activeTab === 'aging' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto shadow-sm">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Detailed Receivables Aging Ledger</h3>
            <span className="text-xs text-slate-400">As of {new Date().toLocaleDateString()}</span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Days Overdue</th>
                <th className="py-3 px-4">Balance Due</th>
                <th className="py-3 px-4">Aging Bucket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {agingData?.reports?.INR?.items?.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">
                    No eligible overdue receivables detected.
                  </td>
                </tr>
              ) : (
                (agingData?.reports?.INR?.items || []).map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">{item.invoiceNumber || item.invoiceId.slice(0, 8)}</td>
                    <td className="py-3 px-4 text-slate-300">{item.customerName}</td>
                    <td className="py-3 px-4 text-slate-400">{item.dueDate}</td>
                    <td className="py-3 px-4 font-semibold text-rose-400">{item.daysOverdue}d</td>
                    <td className="py-3 px-4 font-bold text-white">₹{item.balanceDue}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase bg-slate-800 text-slate-300">
                        {item.agingBucket.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Promises */}
      {activeTab === 'promises' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Promise ID</th>
                <th className="py-3 px-4">Case Reference</th>
                <th className="py-3 px-4">Promised Amount</th>
                <th className="py-3 px-4">Promised Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Fulfilled Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {promises.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">No payment promises recorded.</td>
                </tr>
              ) : (
                promises.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-300">{p.id.slice(0, 8)}...</td>
                    <td className="py-3 px-4 font-bold text-white">{p.collection_case_id?.slice(0, 8) || 'N/A'}</td>
                    <td className="py-3 px-4 font-bold text-white">₹{p.promised_amount} {p.currency}</td>
                    <td className="py-3 px-4 text-slate-300">{p.promised_payment_date}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        p.promise_status === 'fulfilled' ? 'bg-emerald-500/15 text-emerald-400' :
                        p.promise_status === 'broken' ? 'bg-rose-500/15 text-rose-400' :
                        'bg-amber-500/15 text-amber-400'
                      }`}>
                        {p.promise_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">₹{p.fulfilled_amount || '0.00'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Tasks */}
      {activeTab === 'tasks' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Task Title</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assignee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">No collection recovery tasks pending.</td>
                </tr>
              ) : (
                tasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">{t.task_title}</td>
                    <td className="py-3 px-4 text-slate-300 capitalize">{t.task_type.replace('_', ' ')}</td>
                    <td className="py-3 px-4 capitalize">{t.priority}</td>
                    <td className="py-3 px-4 text-slate-300">{new Date(t.due_at).toLocaleDateString()}</td>
                    <td className="py-3 px-4 uppercase">{t.task_status}</td>
                    <td className="py-3 px-4 text-slate-300">{t.assigned_to_name || 'Unassigned'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 5: Disputes */}
      {activeTab === 'disputes' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Dispute Type</th>
                <th className="py-3 px-4">Dispute Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {disputes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-500">No active billing disputes.</td>
                </tr>
              ) : (
                disputes.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">{d.dispute_reference}</td>
                    <td className="py-3 px-4 text-slate-300 capitalize">{d.dispute_type.replace('_', ' ')}</td>
                    <td className="py-3 px-4 font-bold text-white">₹{d.dispute_amount} {d.currency}</td>
                    <td className="py-3 px-4 uppercase">{d.dispute_status}</td>
                    <td className="py-3 px-4 text-slate-300 truncate max-w-xs">{d.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 6: Rules */}
      {activeTab === 'rules' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-white">Automated Collection Workflow Rules</h3>
              <p className="text-xs text-slate-400">Configure event-driven and threshold-based recovery triggers</p>
            </div>
          </div>
          <div className="space-y-3">
            {rules.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No automated collection rules configured.</p>
            ) : (
              rules.map((r) => (
                <div key={r.id} className="p-4 bg-slate-800/40 border border-slate-700/60 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-white text-sm">{r.rule_name}</div>
                    <div className="text-slate-400 mt-0.5">Type: {r.rule_type}</div>
                  </div>
                  <span className={`px-2.5 py-1 rounded text-[11px] font-semibold ${r.is_enabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
                    {r.is_enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateCaseModal
        isOpen={isCreateCaseOpen}
        onClose={() => setIsCreateCaseOpen(false)}
        onSubmit={handleCreateCase}
        customers={customers}
        invoices={invoices}
      />

      <CaseDetailModal
        isOpen={Boolean(selectedCase)}
        onClose={() => setSelectedCase(null)}
        collectionCase={selectedCase}
        onAssignCollector={handleAssignCollector}
        onCloseCase={handleCloseCase}
        onLogActivity={handleLogActivity}
        onOpenPromiseModal={() => setIsPromiseModalOpen(true)}
        onOpenDisputeModal={() => setIsDisputeModalOpen(true)}
        onOpenTaskModal={() => setIsTaskModalOpen(true)}
      />

      <PromiseModal
        isOpen={isPromiseModalOpen}
        onClose={() => setIsPromiseModalOpen(false)}
        onSubmit={handleRecordPromise}
        collectionCase={selectedCase}
      />

      <DisputeModal
        isOpen={isDisputeModalOpen}
        onClose={() => setIsDisputeModalOpen(false)}
        onSubmit={handleCreateDispute}
        collectionCase={selectedCase}
      />

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleCreateTask}
        collectionCase={selectedCase}
      />
    </div>
  );
}
