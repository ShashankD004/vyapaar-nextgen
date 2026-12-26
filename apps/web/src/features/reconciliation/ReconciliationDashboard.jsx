import React from 'react';
import {
  Landmark,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Percent
} from 'lucide-react';

export function ReconciliationDashboard({ stats, onUploadStatement, onNewBankAccount, onOpenMatching }) {
  const s = stats || {
    completionRate: 0,
    matchedTransactions: 0,
    totalTransactions: 0,
    bankAccountsCount: 0,
    statementsCount: 0,
    unmatchedTransactions: 0,
    unmatchedPaymentsCount: 0,
    openExceptionsCount: 0,
    currencyBreakdowns: []
  };

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Completion Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-sm font-medium">Reconciliation Progress</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white mb-2">
            {s.completionRate || 0}%
          </div>
          <div className="w-full bg-slate-800 rounded-full h-2">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(s.completionRate || 0, 100)}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {s.matchedTransactions || 0} of {s.totalTransactions || 0} bank transactions matched
          </p>
        </div>

        {/* Bank Accounts */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-sm font-medium">Active Bank Accounts</span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white">
            {s.bankAccountsCount || 0}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {s.statementsCount || 0} statement(s) imported to date
          </p>
        </div>

        {/* Unmatched Bank Transactions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-sm font-medium">Unmatched Transactions</span>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-amber-400">
            {s.unmatchedTransactions || 0}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {s.unmatchedPaymentsCount || 0} recorded internal payment(s) pending match
          </p>
        </div>

        {/* Open Discrepancies / Exceptions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-sm font-medium">Open Exceptions</span>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-rose-400">
            {s.openExceptionsCount || 0}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Items requiring human investigation
          </p>
        </div>
      </div>

      {((s.bankAccountsCount || 0) === 0 || (s.statementsCount || 0) === 0) && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              {(s.bankAccountsCount || 0) === 0
                ? 'Connect a Bank Account to Start Reconciliation'
                : 'Import a Bank Statement to Begin Matching'}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Add your shop bank account and import a CSV bank statement to match real statement transactions against your recorded customer payments.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(s.bankAccountsCount || 0) === 0 && onNewBankAccount && (
              <button
                type="button"
                onClick={onNewBankAccount}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white border border-slate-700"
              >
                + Add Bank Account
              </button>
            )}
            {onUploadStatement && (
              <button
                type="button"
                onClick={onUploadStatement}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
              >
                Import Statement
              </button>
            )}
          </div>
        </div>
      )}

      {/* Currency Totals Breakdown */}
      {s.currencyBreakdowns && s.currencyBreakdowns.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            Currency Balances & Reconciliation Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Currency</th>
                  <th className="px-4 py-3">Total Credits</th>
                  <th className="px-4 py-3">Matched Credits</th>
                  <th className="px-4 py-3">Unmatched Credits</th>
                  <th className="px-4 py-3">Total Debits</th>
                  <th className="px-4 py-3">Matched Debits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {s.currencyBreakdowns.map((cur) => (
                  <tr key={cur.currency} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-white">{cur.currency}</td>
                    <td className="px-4 py-3 text-emerald-400 font-mono">
                      +{cur.totalCredits}
                    </td>
                    <td className="px-4 py-3 text-emerald-300 font-mono">
                      +{cur.matchedCredits}
                    </td>
                    <td className="px-4 py-3 text-amber-400 font-mono">
                      +{cur.unmatchedCredits}
                    </td>
                    <td className="px-4 py-3 text-rose-400 font-mono">
                      -{cur.totalDebits}
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono">
                      -{cur.matchedDebits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Action Toolbar */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={onUploadStatement}
          className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Import Bank Statement
        </button>
        <button
          onClick={onNewBankAccount}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-medium border border-slate-700 transition-colors"
        >
          <Landmark className="w-4 h-4" />
          Configure Bank Account
        </button>
        <button
          onClick={onOpenMatching}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" />
          Open Matching Workspace
        </button>
      </div>
    </div>
  );
}
