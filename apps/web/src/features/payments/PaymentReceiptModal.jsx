import React from 'react';
import { X, Printer, CheckCircle2 } from 'lucide-react';

export function PaymentReceiptModal({
  isOpen,
  onClose,
  receipt
}) {
  if (!isOpen || !receipt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-semibold text-white">Payment Receipt</h3>
            <p className="text-xs text-slate-400 font-mono">{receipt.receiptNumber}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              title="Print Receipt"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper */}
        <div className="mt-4 p-6 bg-slate-950 rounded-xl border border-slate-800 font-sans text-xs text-slate-300 space-y-6">
          <div className="flex justify-between items-start border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">VYAAPAAR NEXTGEN</h2>
              <p className="text-[11px] text-slate-400">Official Payment Acknowledgement</p>
            </div>
            <div className="text-right font-mono">
              <span className="block text-slate-400">Date: {receipt.date}</span>
              <span className="block text-sky-400 font-bold">{receipt.paymentReference}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-slate-500 uppercase tracking-wider text-[10px] block mb-1">
                Received From:
              </span>
              <p className="text-sm font-semibold text-white">{receipt.customer?.name}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-500 uppercase tracking-wider text-[10px] block mb-1">
                Amount Received:
              </span>
              <p className="text-lg font-bold text-emerald-400 font-mono">
                {receipt.paymentDetails?.currency} {receipt.paymentDetails?.amount}
              </p>
              <span className="text-[11px] text-slate-400 capitalize">
                Via {receipt.paymentDetails?.method?.replace('_', ' ')}
              </span>
            </div>
          </div>

          {receipt.paymentDetails?.externalReference && (
            <div className="p-2.5 bg-slate-900 rounded border border-slate-800 font-mono text-[11px]">
              <span className="text-slate-500">Transaction / UTR:</span>{' '}
              <span className="text-white">{receipt.paymentDetails.externalReference}</span>
            </div>
          )}

          {/* Allocation Breakdown */}
          {receipt.allocations && receipt.allocations.length > 0 && (
            <div className="overflow-x-auto">
              <p className="font-semibold text-white mb-2">Invoice Settlement Breakdown</p>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 text-[10px] uppercase">
                    <th className="py-2">Invoice Number</th>
                    <th className="py-2 text-right">Settled Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {receipt.allocations.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 font-mono text-white">{a.invoiceNumber}</td>
                      <td className="py-2 text-right font-mono text-emerald-400">
                        {a.currency} {a.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-500">
            <span>Verified System Electronic Receipt</span>
            <span>Generated: {new Date(receipt.generatedAt).toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
