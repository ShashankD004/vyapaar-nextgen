import React from 'react';
import { Check, ArrowUpRight, Sparkles } from 'lucide-react';

export function PlanComparisonGrid({ plans = [], currentPlanCode = '', onSubscribe, onUpgrade, onDowngrade }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {plans.map((plan) => {
        const isCurrent = plan.planCode === currentPlanCode;
        return (
          <div
            key={plan.planCode}
            className={`bg-slate-900/70 border rounded-xl p-5 flex flex-col justify-between gap-4 ${
              isCurrent ? 'border-sky-500/60 ring-1 ring-sky-500/30' : 'border-slate-800'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-base font-bold text-white">{plan.name}</h4>
                {isCurrent && (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    Current
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold text-white font-mono">
                {plan.currency} {plan.basePrice}
                <span className="text-xs font-normal text-slate-400"> / {plan.billingInterval}</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">{plan.description}</p>

              <ul className="mt-4 space-y-1.5 text-xs text-slate-300">
                {Object.entries(plan.features || {}).slice(0, 6).map(([k, cfg]) => (
                  <li key={k} className="flex items-center gap-1.5">
                    <Check className={`w-3.5 h-3.5 ${cfg.enabled ? 'text-emerald-400' : 'text-slate-600'}`} />
                    <span className={cfg.enabled ? 'text-slate-200' : 'text-slate-500 line-through'}>
                      {k.replace(/_/g, ' ')}: {cfg.limitValue === -1 ? 'Unlimited' : cfg.limitValue ?? (cfg.enabled ? 'Yes' : 'No')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {!isCurrent && (
              <div className="space-y-2 pt-3 border-t border-slate-800">
                {!currentPlanCode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onSubscribe?.(plan.planCode, false)}
                      className="w-full px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
                    >
                      Select {plan.name}
                    </button>
                    {Number(plan.trialDays) > 0 && (
                      <button
                        type="button"
                        onClick={() => onSubscribe?.(plan.planCode, true)}
                        className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Start {plan.trialDays}-Day Trial</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onUpgrade?.(plan.planCode)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Upgrade</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDowngrade?.(plan.planCode)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      Downgrade
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
