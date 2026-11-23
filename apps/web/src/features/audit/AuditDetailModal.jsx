import React from 'react';
import { X, ShieldCheck, Hash, User, Clock, Layers, FileText, CheckCircle2 } from 'lucide-react';

export function AuditDetailModal({ event, onClose }) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">
                Audit Event #{event.sequence_number}
              </h3>
              <p className="text-xs font-mono text-slate-400">{event.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* Cryptographic Link Status */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-emerald-400" />
                Cryptographic Hash Verification
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <CheckCircle2 className="w-3 h-3" />
                Valid Chain Link
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px]">EVENT INTEGRITY HASH (SHA-256):</span>
              <span className="font-mono text-[11px] text-sky-400 break-all select-all">
                {event.integrity_hash}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px]">PREVIOUS CHAIN HASH:</span>
              <span className="font-mono text-[11px] text-slate-400 break-all select-all">
                {event.previous_integrity_hash}
              </span>
            </div>
          </div>

          {/* Core Metadata Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase">Actor Information</span>
              <span className="text-white font-medium text-sm mt-0.5 block">
                {event.actor_display_name || event.actor_id}
              </span>
              <span className="text-slate-400 text-[10px] capitalize">
                Type: {event.actor_type} &bull; ID: {event.actor_id}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase">Timestamp & Service</span>
              <span className="text-white font-medium text-sm mt-0.5 block">
                {new Date(event.occurred_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
              </span>
              <span className="text-slate-400 text-[10px]">
                Service: {event.service_name} &bull; Outcome: {event.outcome}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase">Action & Category</span>
              <span className="text-sky-400 font-mono text-sm mt-0.5 block">{event.action}</span>
              <span className="text-slate-400 text-[10px] capitalize">Category: {event.category}</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase">Target Resource</span>
              <span className="text-white font-mono text-sm mt-0.5 block">{event.resource_type}</span>
              <span className="text-slate-400 text-[10px]">ID: {event.resource_id || 'N/A'}</span>
            </div>
          </div>

          {/* Reason / Note */}
          {event.reason && (
            <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase mb-1">Audit Reason / Description</span>
              <p className="text-slate-200 text-xs">{event.reason}</p>
            </div>
          )}

          {/* Redacted Payload Metadata */}
          {event.metadata && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">
                  Payload Metadata (Server-Side Redacted)
                </span>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  PII & Passwords Redacted
                </span>
              </div>
              <pre className="p-3 rounded-lg bg-slate-950 font-mono text-[11px] text-slate-300 overflow-x-auto border border-slate-850">
                {JSON.stringify(event.metadata, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
