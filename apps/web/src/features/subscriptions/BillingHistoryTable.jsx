import React from 'react';

export function BillingHistoryTable({ records = [] }) {
  if (records.length === 0) {
    return (
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 text-xs text-slate-400">
        No subscription billing records yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto bg-slate-900/70 border border-slate-800 rounded-xl">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
          <tr>
            <th className="px-4 py-3 font-medium">Reference</th>
            <th className="px-4 py-3 font-medium">Plan</th>
            <th className="px-4 py-3 font-medium">Base</th>
            <th className="px-4 py-3 font-medium">GST / Tax</th>
            <th className="px-4 py-3 font-medium">Total</th>
            <th className="px-4 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70 text-slate-200 font-mono">
          {records.map((rec) => (
            <tr key={rec.id} className="hover:bg-slate-800/40">
              <td className="px-4 py-3 text-white">{rec.billingReference}</td>
              <td className="px-4 py-3 uppercase text-sky-400">{rec.planCode}</td>
              <td className="px-4 py-3">{rec.currency} {rec.baseAmount}</td>
              <td className="px-4 py-3">{rec.currency} {rec.taxAmount}</td>
              <td className="px-4 py-3 font-semibold text-white">{rec.currency} {rec.totalAmount}</td>
              <td className="px-4 py-3">{rec.paymentStatus}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
