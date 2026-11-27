import React from 'react';

export function UsageLimitsPanel({ entitlements = [], usage = [] }) {
  const usageMap = new Map(usage.map((u) => [u.featureCode, Number(u.usedValue || 0)]));

  if (entitlements.length === 0) {
    return (
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 text-xs text-slate-400">
        No feature entitlements provisioned yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {entitlements.map((ent) => {
        const used = usageMap.get(ent.featureCode) || 0;
        const limit = ent.limitValue !== null && ent.limitValue !== undefined ? Number(ent.limitValue) : null;
        const unlimited = limit === -1;
        const pct = unlimited || !limit ? 0 : Math.min(100, Math.round((used / limit) * 100));

        return (
          <div key={ent.featureCode} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase">{ent.featureCode.replace(/_/g, ' ')}</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded border ${
                  ent.enabled
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {ent.enabled ? 'Enabled' : 'Locked'}
              </span>
            </div>
            <div className="text-xs text-slate-400 font-mono">
              Used: {used} / {unlimited ? 'Unlimited' : limit ?? 'N/A'} {ent.unit || ''}
            </div>
            {!unlimited && limit > 0 && (
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-500" style={{ width: `${pct}%` }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
