import React, { useState } from 'react';
import { Eye, ShieldAlert, Sparkles, X } from 'lucide-react';

export function InvoiceRiskTable({ assessments = [] }) {
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  if (assessments.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-xs">
        No invoice risk assessments recorded yet.
      </div>
    );
  }

  const getRiskBadge = (score, band) => {
    switch (band) {
      case 'critical':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">{score} (Critical)</span>;
      case 'high':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">{score} (High)</span>;
      case 'medium':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{score} (Medium)</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{score} (Low)</span>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-800/60 text-slate-400 uppercase tracking-wider font-mono border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Invoice Number</th>
                <th className="px-4 py-3">Outstanding Balance</th>
                <th className="px-4 py-3">Risk Score</th>
                <th className="px-4 py-3">Assessed At</th>
                <th className="px-4 py-3">Rationale Summary</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {assessments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-sky-400">
                    {a.invoice_number || 'INV'}
                  </td>
                  <td className="px-4 py-3 font-medium text-white">
                    ₹{Number(a.amount_outstanding).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    {getRiskBadge(a.risk_score, a.risk_band)}
                  </td>
                  <td className="px-4 py-3 text-slate-400 font-mono">
                    {a.assessed_at ? new Date(a.assessed_at).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-300 max-w-xs truncate">
                    {a.recommendation_summary}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedAssessment(a)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                      title="Explain Risk Factors"
                    >
                      <Eye className="w-3.5 h-3.5 text-sky-400" />
                      <span>Factors</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Factor Breakdown Modal */}
      {selectedAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-semibold text-white">
                  Explainable Risk Breakdown: {selectedAssessment.invoice_number}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAssessment(null)}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-800/40 border border-slate-700/60 rounded-lg flex items-center justify-between">
                <div>
                  <span className="text-slate-400">Total Explainable Score</span>
                  <div className="text-xl font-bold text-white">{selectedAssessment.risk_score} / 100</div>
                </div>
                <div>{getRiskBadge(selectedAssessment.risk_score, selectedAssessment.risk_band)}</div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
                  6-Factor Auditable Breakdown
                </h4>
                {selectedAssessment.factor_scores &&
                  Object.entries(selectedAssessment.factor_scores).map(([key, val]) => (
                    <div
                      key={key}
                      className="p-2.5 bg-slate-800/30 rounded border border-slate-700/40 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-medium text-slate-200 capitalize">
                          {key.replace('_', ' ')}
                        </span>
                        <p className="text-[11px] text-slate-400">{val.rationale}</p>
                      </div>
                      <span className="font-mono font-bold text-sky-400 ml-3">
                        {val.score} / {val.max} pts
                      </span>
                    </div>
                  ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedAssessment(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
