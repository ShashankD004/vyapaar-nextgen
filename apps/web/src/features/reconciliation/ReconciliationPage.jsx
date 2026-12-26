import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Landmark,
  CheckCircle2,
  AlertTriangle,
  History,
  Layers,
  Clock,
  Sparkles,
  Search,
  Plus,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ReconciliationDashboard } from './ReconciliationDashboard.jsx';
import { BankAccountModal } from './BankAccountModal.jsx';
import { StatementUploadModal } from './StatementUploadModal.jsx';
import { MatchingWorkspace } from './MatchingWorkspace.jsx';
import { ExceptionModal } from './ExceptionModal.jsx';
import {
  fetchReconciliationStats,
  fetchBankAccounts,
  createBankAccount,
  inspectStatement,
  uploadStatement,
  fetchStatements,
  fetchStatementTransactions,
  fetchMatchCandidates,
  createManualMatch,
  runAutoMatching,
  reverseMatch,
  fetchSessions,
  createSession,
  completeSession,
  approveSession,
  fetchExceptions,
  resolveException
} from '../../services/api.js';

export function ReconciliationPage({ auth = {} }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [statements, setStatements] = useState([]);
  const [selectedStatementId, setSelectedStatementId] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Modals
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedException, setSelectedException] = useState(null);

  const authCtx = useAuth();
  const token = auth.token || authCtx?.token || '';
  const orgId = auth.activeOrgId || auth.organizationId || authCtx?.activeOrgId || '';

  const loadData = async () => {
    if (!token || !orgId) return;
    try {
      setLoading(true);
      setError('');
      const [statsRes, accountsRes, stmtsRes, sessionsRes, exceptionsRes] = await Promise.all([
        fetchReconciliationStats(token, orgId),
        fetchBankAccounts({}, token, orgId).catch(() => ({ data: [] })),
        fetchStatements({}, token, orgId).catch(() => ({ data: [] })),
        fetchSessions({}, token, orgId).catch(() => ({ data: [] })),
        fetchExceptions({}, token, orgId).catch(() => ({ data: [] }))
      ]);

      if (statsRes?.data) setStats(statsRes.data);
      if (accountsRes?.data) setBankAccounts(accountsRes.data);
      if (stmtsRes?.data) setStatements(stmtsRes.data);
      if (sessionsRes?.data) setSessions(sessionsRes.data);
      if (exceptionsRes?.data) setExceptions(exceptionsRes.data);

      if (stmtsRes?.data?.length > 0 && !selectedStatementId) {
        setSelectedStatementId(stmtsRes.data[0].id);
      }
    } catch (err) {
      console.error('Failed to load reconciliation data:', err);
      setError(err.message || 'Failed to load reconciliation data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token, orgId]);

  // Load statement transactions when statement changes
  useEffect(() => {
    if (!selectedStatementId || !token || !orgId) return;
    fetchStatementTransactions(selectedStatementId, { limit: 100 }, token, orgId)
      .then((res) => {
        if (res?.data) {
          setTransactions(res.data);
          if (res.data.length > 0) {
            setSelectedTransaction(res.data[0]);
          }
        }
      })
      .catch((err) => console.error('Failed to load transactions:', err));
  }, [selectedStatementId, token, orgId]);

  // Load candidates when selected transaction changes
  useEffect(() => {
    if (!selectedTransaction || !token || !orgId) {
      setCandidates([]);
      return;
    }
    setCandidatesLoading(true);
    fetchMatchCandidates(selectedTransaction.id, token, orgId)
      .then((res) => {
        setCandidates(res?.data?.candidates || []);
      })
      .catch((err) => {
        console.error('Failed to load match candidates:', err);
        setCandidates([]);
      })
      .finally(() => setCandidatesLoading(false));
  }, [selectedTransaction?.id, token, orgId]);

  const handleCreateBankAccount = async (data) => {
    await createBankAccount(data, token, orgId);
    loadData();
  };

  const handleInspectStatement = async (data) => {
    return (await inspectStatement(data, token, orgId)).data;
  };

  const handleProcessStatement = async (data) => {
    const res = await uploadStatement(data, token, orgId);
    loadData();
    return res.data;
  };

  const handleConfirmMatch = async (tx, payment, cand) => {
    await createManualMatch(
      {
        bank_transaction_id: tx.id,
        payment_id: payment.id,
        match_reason: cand.matchReason
      },
      token,
      orgId
    );
    loadData();
    if (selectedStatementId) {
      const res = await fetchStatementTransactions(selectedStatementId, {}, token, orgId);
      if (res?.data) setTransactions(res.data);
    }
  };

  const handleRunAutoMatching = async () => {
    await runAutoMatching({ statement_id: selectedStatementId }, token, orgId);
    loadData();
    if (selectedStatementId) {
      const res = await fetchStatementTransactions(selectedStatementId, {}, token, orgId);
      if (res?.data) setTransactions(res.data);
    }
  };

  const handleResolveException = async (excId, data) => {
    await resolveException(excId, data, token, orgId);
    loadData();
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Landmark className="w-7 h-7 text-sky-400" />
            Bank Reconciliation
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compare external bank statement transactions against recorded payments with explainable matching
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAccountModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Bank Account
          </button>
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Import Statement
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-1">
        {[
          { id: 'overview', label: 'Overview Dashboard', icon: Layers },
          { id: 'workspace', label: 'Matching Workspace', icon: CheckCircle2 },
          { id: 'accounts', label: 'Bank Accounts', icon: Landmark },
          { id: 'statements', label: 'Imported Statements', icon: FileSpreadsheet },
          { id: 'sessions', label: 'Sessions & Approvals', icon: History },
          { id: 'exceptions', label: 'Exceptions & Discrepancies', icon: AlertTriangle }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW DASHBOARD */}
      {activeTab === 'overview' && (
        <ReconciliationDashboard
          stats={stats}
          onUploadStatement={() => setShowUploadModal(true)}
          onNewBankAccount={() => setShowAccountModal(true)}
          onOpenMatching={() => setActiveTab('workspace')}
        />
      )}

      {/* TAB 2: MATCHING WORKSPACE */}
      {activeTab === 'workspace' && (
        <MatchingWorkspace
          transactions={transactions}
          onSelectTransaction={setSelectedTransaction}
          selectedTransaction={selectedTransaction}
          candidates={candidates}
          candidatesLoading={candidatesLoading}
          onConfirmMatch={handleConfirmMatch}
          onRunAutoMatching={handleRunAutoMatching}
          onCreateException={() => setActiveTab('exceptions')}
          auth={auth}
        />
      )}

      {/* TAB 3: BANK ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <h3 className="text-sm font-semibold text-white">Configured Bank Accounts</h3>
            <button
              onClick={() => setShowAccountModal(true)}
              className="text-xs text-sky-400 hover:underline"
            >
              + Add Bank Account
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-3">Bank Name</th>
                <th className="p-3">Account Name</th>
                <th className="p-3">Masked Number</th>
                <th className="p-3">Type</th>
                <th className="p-3">Currency</th>
                <th className="p-3">Balance</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-xs">
              {bankAccounts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">
                    No bank accounts configured yet.
                  </td>
                </tr>
              ) : (
                bankAccounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-white">{acc.bank_name}</td>
                    <td className="p-3">{acc.account_name}</td>
                    <td className="p-3 font-mono text-slate-400">{acc.account_identifier_masked}</td>
                    <td className="p-3 capitalize">{acc.account_type}</td>
                    <td className="p-3">{acc.account_currency}</td>
                    <td className="p-3 font-mono text-emerald-400">{acc.current_balance}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] uppercase">
                        {acc.account_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: IMPORTED STATEMENTS */}
      {activeTab === 'statements' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <h3 className="text-sm font-semibold text-white">Imported Statement Files</h3>
            <button
              onClick={() => setShowUploadModal(true)}
              className="text-xs text-sky-400 hover:underline"
            >
              + Upload Statement
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">File Name</th>
                <th className="p-3">Bank Account</th>
                <th className="p-3">Total Rows</th>
                <th className="p-3">Imported Rows</th>
                <th className="p-3">Status</th>
                <th className="p-3">Imported At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-xs">
              {statements.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">
                    No statements uploaded yet.
                  </td>
                </tr>
              ) : (
                statements.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-semibold text-sky-400">
                      {st.statement_reference}
                    </td>
                    <td className="p-3">{st.file_name}</td>
                    <td className="p-3">
                      {st.bankAccount ? `${st.bankAccount.bank_name} - ${st.bankAccount.account_name}` : '—'}
                    </td>
                    <td className="p-3 font-mono">{st.total_rows}</td>
                    <td className="p-3 font-mono text-emerald-400">{st.imported_rows}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 text-[10px] uppercase">
                        {st.processing_status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">
                      {new Date(st.imported_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: SESSIONS & APPROVALS */}
      {activeTab === 'sessions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <h3 className="text-sm font-semibold text-white">Reconciliation Sessions & Approvals</h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-3">Session Ref</th>
                <th className="p-3">Status</th>
                <th className="p-3">Matched Count</th>
                <th className="p-3">Discrepancies</th>
                <th className="p-3">Approved By</th>
                <th className="p-3">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-xs">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    No reconciliation sessions recorded.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-semibold text-sky-400">
                      {s.session_reference}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] uppercase">
                        {s.reconciliation_status}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{s.matched_transactions}</td>
                    <td className="p-3 font-mono text-amber-400">{s.discrepancy_count}</td>
                    <td className="p-3 text-slate-400">{s.approved_by || 'Pending'}</td>
                    <td className="p-3 text-slate-400">{new Date(s.created_at).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: EXCEPTIONS & DISCREPANCIES */}
      {activeTab === 'exceptions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-white">Discrepancy & Exception Registry</h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-3">Type</th>
                <th className="p-3">Severity</th>
                <th className="p-3">Description</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-xs">
              {exceptions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    No exceptions or discrepancies logged.
                  </td>
                </tr>
              ) : (
                exceptions.map((exc) => (
                  <tr key={exc.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-mono text-slate-200">{exc.exception_type}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] uppercase font-semibold ${
                          exc.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}
                      >
                        {exc.severity}
                      </span>
                    </td>
                    <td className="p-3 max-w-xs truncate">{exc.description}</td>
                    <td className="p-3 font-mono text-white">
                      {exc.discrepancy_amount ? `${exc.discrepancy_amount} ${exc.currency}` : '—'}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] uppercase ${
                          exc.resolution_status === 'resolved'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {exc.resolution_status}
                      </span>
                    </td>
                    <td className="p-3">
                      {exc.resolution_status === 'open' && (
                        <button
                          onClick={() => setSelectedException(exc)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded text-xs"
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <BankAccountModal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        onSave={handleCreateBankAccount}
      />

      <StatementUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        bankAccounts={bankAccounts}
        onInspect={handleInspectStatement}
        onProcess={handleProcessStatement}
      />

      <ExceptionModal
        isOpen={Boolean(selectedException)}
        exception={selectedException}
        onClose={() => setSelectedException(null)}
        onResolve={handleResolveException}
      />
    </div>
  );
}
