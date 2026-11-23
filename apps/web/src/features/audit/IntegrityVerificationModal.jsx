import React, { useState } from 'react';
import { X, Lock, CheckCircle2, AlertTriangle, ShieldCheck, RefreshCw, ArrowRight } from 'lucide-react';
import { verifyAuditIntegrity } from '../../services/api.js';

export function IntegrityVerificationModal({ onClose, token, organizationId }) {
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleVerify = async () => {
    try {
      setVerifying(true);
      setError(null);
      const res = await verifyAuditIntegrity({}, token, organizationId);
      setResult(res.data);
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Lock className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">Cryptographic Hash-Chain Verification</h3>
              <p className="text-xs text-slate-400">SHA-256 mathematical proof of append-only ledger continuity</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs">
          <p className="text-slate-300">
            This operation traverses every audit record in this organization&apos;s ledger from the Genesis block to
            the stream Head, mathematically recalculating each event&apos;s canonical SHA-256 hash and verifying that
            the hash chain link is unbroken.
          </p>

          {/* Visual Hash Chain Diagram */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Cryptographic Chaining Model
            </span>
            <div className="flex items-center gap-2 overflow-x-auto py-1 text-[11px] font-mono">
              <div className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-400">
                Genesis Block (0000...0000)
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <div className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-sky-400">
                Event #1 (H₁)
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <div className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-sky-400">
                Event #2 (H₂)
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <div className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold">
                Head (Hₙ)
              </div>
            </div>
          </div>

          {/* Results State */}
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Ledger Chain Valid & Tamper-Evident
              </div>
              <div className="text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-400">Events Verified:</span>{' '}
                  <span className="font-semibold text-white">{result.event_count}</span>
                </div>
                <div>
                  <span className="text-slate-400">Head Hash:</span>{' '}
                  <span className="font-mono text-emerald-300 break-all">{result.head_hash}</span>
                </div>
                <div>
                  <span className="text-slate-400">Checkpoint ID:</span>{' '}
                  <span className="font-mono text-slate-400">{result.checkpoint_id}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Close
          </button>

          <button
            onClick={handleVerify}
            disabled={verifying}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {verifying && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            {verifying ? 'Verifying Hashes...' : 'Run Cryptographic Verification'}
          </button>
        </div>
      </div>
    </div>
  );
}
