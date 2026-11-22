import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  CreditCard,
  Building,
  Info
} from 'lucide-react';

export function MatchingWorkspace({
  transactions = [],
  onSelectTransaction,
  selectedTransaction,
  candidates = [],
  candidatesLoading = false,
  onConfirmMatch,
  onReverseMatch,
  onRunAutoMatching,
  onCreateException,
  auth
}) {
  const [filterStatus, setFilterStatus] = useState('unmatched');
  const [searchQuery, setSearchQuery] = useState('');
  const [matchingActionLoading, setMatchingActionLoading] = useState(false);

  const filteredTransactions = transactions.filter((tx) => {
    if (filterStatus !== 'all' && tx.matching_status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const desc = (tx.description || '').toLowerCase();
      const ref = (tx.transaction_reference || '').toLowerCase();
      const party = (tx.counterparty_name || '').toLowerCase();
      return desc.includes(q) || ref.includes(q) || party.includes(q);
    }
    return true;
  });

  const getScoreColor = (score) => {
    if (score >= 95) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (score >= 80) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-slate-400 bg-slate-800 border-slate-700';
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div className="flex items-center gap-2">
          {['unmatched', 'matched', 'all'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                filterStatus === st
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {st} Transactions
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search description, reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 w-64"
            />
          </div>

          <button
            onClick={onRunAutoMatching}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Run Auto-Matching
          </button>
        </div>
      </div>

      {/* Split View Container */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT PANE: Bank Transactions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[600px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Building className="w-4 h-4 text-sky-400" />
              Bank Statement Transactions ({filteredTransactions.length})
            </h3>
            <span className="text-xs text-slate-400">Click a row to match</span>
          </div>

          <div className="overflow-y-auto flex-1 space-y-2 pr-1">
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No bank transactions found matching current filter.
              </div>
            ) : (
              filteredTransactions.map((tx) => {
                const isSelected = selectedTransaction?.id === tx.id;
                const isCredit = tx.transaction_type === 'credit';
                return (
                  <div
                    key={tx.id}
                    onClick={() => onSelectTransaction(tx)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-sky-500/10 border-sky-500/50 shadow-md ring-1 ring-sky-500/30'
                        : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white line-clamp-1">
                          {tx.description}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {tx.transaction_date}
                          {tx.transaction_reference && (
                            <span className="ml-2 font-mono text-slate-300">
                              Ref: {tx.transaction_reference}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right whitespace-nowrap">
                        <div
                          className={`text-sm font-bold font-mono ${
                            isCredit ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {tx.amount} {tx.currency}
                        </div>
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide mt-1 ${
                            tx.matching_status === 'matched'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {tx.matching_status}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: Candidate Payments & Matching Actions */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[600px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              Recorded Payment Candidates
            </h3>
            {selectedTransaction && (
              <button
                onClick={() => onCreateException(selectedTransaction)}
                className="text-xs text-rose-400 hover:underline flex items-center gap-1"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Log Discrepancy
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1 space-y-3 pr-1">
            {!selectedTransaction ? (
              <div className="text-center py-20 text-slate-400 text-sm">
                Select a bank transaction on the left to evaluate matching candidates.
              </div>
            ) : candidatesLoading ? (
              <div className="text-center py-20 text-slate-400 text-sm">
                Evaluating candidate payments against deterministic rules...
              </div>
            ) : candidates.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-sm space-y-3">
                <Info className="w-8 h-8 text-slate-500 mx-auto" />
                <p>No matching candidate payments found for this transaction amount or reference.</p>
                <button
                  onClick={() => onCreateException(selectedTransaction)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700"
                >
                  Create Unmatched Exception
                </button>
              </div>
            ) : (
              candidates.map((cand) => {
                const p = cand.payment;
                const score = cand.confidenceScore;
                return (
                  <div
                    key={p.id}
                    className="p-4 bg-slate-800/40 border border-slate-700/60 rounded-xl space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-sky-400">
                            {p.payment_reference}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold border ${getScoreColor(
                              score
                            )}`}
                          >
                            Score: {score}%
                          </span>
                        </div>
                        <div className="text-xs text-slate-200 font-medium mt-1">
                          {p.customer_name_snapshot || p.customer_name || 'Customer Payment'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Date: {p.payment_date} • Method: {p.payment_method}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-bold font-mono text-white">
                          {p.amount} {p.currency}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Unallocated: {p.unallocated_amount || p.amount}
                        </div>
                      </div>
                    </div>

                    {/* Transparent Match Reason Explanation */}
                    <div className="p-2.5 bg-slate-900/60 rounded-lg text-xs text-slate-300 border border-slate-800">
                      <div className="font-semibold text-slate-200 text-[11px] mb-0.5">
                        Rule Applied: {cand.ruleApplied}
                      </div>
                      <div className="text-[11px] text-slate-400">{cand.matchReason}</div>
                    </div>

                    {/* Action Button */}
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => onConfirmMatch(selectedTransaction, p, cand)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm Match
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
