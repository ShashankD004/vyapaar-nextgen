import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';

export function AccessDeniedPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div
        data-testid="access-denied-container"
        className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6 shadow-2xl"
      >
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white">Access Denied</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            You do not possess the required permissions or organizational role to access this resource or execute this operation.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-left text-xs space-y-1.5">
          <span className="font-semibold text-slate-300 block">Security Invariant:</span>
          <p className="text-slate-400 text-[11px] leading-relaxed">
            Vyapaar NextGEN enforces deny-by-default role-based access control. If you require access, please contact your Organization's Business Owner or Finance Administrator.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Go Back
          </button>
          <Link
            to="/"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors flex items-center gap-1.5 shadow-lg shadow-sky-600/20"
          >
            <Home className="w-3.5 h-3.5" /> Platform Home
          </Link>
        </div>
      </div>
    </div>
  );
}
