import React, { useState } from 'react';
import { Sliders, RefreshCw, TrendingUp, AlertTriangle } from 'lucide-react';

export function WhatIfSimulator({ onSimulate }) {
  const [collectionDelta, setCollectionDelta] = useState(10);
  const [delayShift, setDelayShift] = useState(0);
  const [promiseRate, setPromiseRate] = useState(85);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRun = async () => {
    try {
      setLoading(true);
      const res = await onSimulate({
        collection_rate_adjustment_percent: Number(collectionDelta),
        delay_shift_days: Number(delayShift),
        promise_fulfillment_rate: Number(promiseRate) / 100
      });
      if (res?.data) {
        setResult(res.data);
      }
    } catch (err) {
      alert(`Simulation error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-sky-400" />
            What-If Cash Flow Scenario Simulator
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Simulate operational variables in-memory to test liquidity scenarios without touching database records.
          </p>
        </div>
        <button
          onClick={handleRun}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Simulating...' : 'Run Simulation'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
        {/* Slider 1 */}
        <div className="bg-slate-800/40 p-4 rounded-lg border border-slate-700/50 space-y-3">
          <div className="flex justify-between">
            <span className="text-slate-300 font-medium">Collection Velocity Adjustment</span>
            <span className="font-mono text-sky-400 font-bold">{collectionDelta > 0 ? `+${collectionDelta}%` : `${collectionDelta}%`}</span>
          </div>
          <input
            type="range"
            min="-20"
            max="30"
            value={collectionDelta}
            onChange={(e) => setCollectionDelta(Number(e.target.value))}
            className="w-full"
          />
          <p className="text-[11px] text-slate-400">Simulate intensive dunning or discount acceleration impact.</p>
        </div>

        {/* Slider 2 */}
        <div className="bg-slate-800/40 p-4 rounded-lg border border-slate-700/50 space-y-3">
          <div className="flex justify-between">
            <span className="text-slate-300 font-medium">Debtor Payment Delay Shift</span>
            <span className="font-mono text-amber-400 font-bold">+{delayShift} days</span>
          </div>
          <input
            type="range"
            min="0"
            max="60"
            value={delayShift}
            onChange={(e) => setDelayShift(Number(e.target.value))}
            className="w-full"
          />
          <p className="text-[11px] text-slate-400">Simulate macroeconomic slowdown or supply chain disruption.</p>
        </div>

        {/* Slider 3 */}
        <div className="bg-slate-800/40 p-4 rounded-lg border border-slate-700/50 space-y-3">
          <div className="flex justify-between">
            <span className="text-slate-300 font-medium">Promise Fulfillment Probability</span>
            <span className="font-mono text-emerald-400 font-bold">{promiseRate}%</span>
          </div>
          <input
            type="range"
            min="40"
            max="100"
            value={promiseRate}
            onChange={(e) => setPromiseRate(Number(e.target.value))}
            className="w-full"
          />
          <p className="text-[11px] text-slate-400">Estimated realization from currently active payment promises.</p>
        </div>
      </div>

      {/* Simulation Results Card */}
      {result && (
        <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Projected Simulation Outcomes
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-slate-900 rounded-lg">
              <span className="text-slate-400">Baseline Target</span>
              <div className="text-lg font-bold text-white">₹{Number(result.baselineExpected).toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 bg-slate-900 rounded-lg">
              <span className="text-slate-400">Projected Total Cash</span>
              <div className="text-lg font-bold text-emerald-400">₹{Number(result.totalProjectedRecovery).toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 bg-slate-900 rounded-lg">
              <span className="text-slate-400">Net Liquidity Variance</span>
              <div className={`text-lg font-bold ${Number(result.netDeltaAmount) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {Number(result.netDeltaAmount) >= 0 ? `+₹${Number(result.netDeltaAmount).toLocaleString('en-IN')}` : `₹${Number(result.netDeltaAmount).toLocaleString('en-IN')}`}
              </div>
            </div>
            <div className="p-3 bg-slate-900 rounded-lg">
              <span className="text-slate-400">Cash Flow Impact</span>
              <div className="text-lg font-bold text-sky-400">{result.liquidityImpact}</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            {result.notes}
          </p>
        </div>
      )}
    </div>
  );
}
