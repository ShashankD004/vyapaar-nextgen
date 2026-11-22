import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  HelpCircle
} from 'lucide-react';

export function StatementUploadModal({
  isOpen,
  onClose,
  bankAccounts = [],
  onInspect,
  onProcess
}) {
  const [step, setStep] = useState(1); // 1: Select & Upload, 2: Column Mapping, 3: Import Summary
  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || '');
  const [csvContent, setCsvContent] = useState('');
  const [fileName, setFileName] = useState('statement.csv');
  const [openingBalance, setOpeningBalance] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [inspectResult, setInspectResult] = useState(null);
  const [columnMapping, setColumnMapping] = useState({
    transaction_date: '',
    value_date: '',
    description: '',
    reference_number: '',
    debit: '',
    credit: '',
    amount: '',
    transaction_type: '',
    counterparty_name: ''
  });
  const [importSummary, setImportSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvContent(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  const handleInspect = async () => {
    if (!bankAccountId) {
      setError('Please select a bank account');
      return;
    }
    if (!csvContent || csvContent.trim().length === 0) {
      setError('Please select a CSV file or paste statement content');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await onInspect({ csv_content: csvContent, file_format: 'csv' });
      setInspectResult(res);

      // Auto-guess column mappings from raw headers
      const headers = res.headers || [];
      const newMapping = { ...columnMapping };

      const findHeader = (candidates) => {
        for (const c of candidates) {
          const match = headers.find((h) => h.toLowerCase().includes(c.toLowerCase()));
          if (match) return match;
        }
        return '';
      };

      newMapping.transaction_date = findHeader(['date', 'txn date', 'posting date']);
      newMapping.description = findHeader(['description', 'particulars', 'narration', 'details']);
      newMapping.reference_number = findHeader(['ref', 'reference', 'chq', 'utr', 'txn id']);
      newMapping.debit = findHeader(['debit', 'dr', 'withdrawal']);
      newMapping.credit = findHeader(['credit', 'cr', 'deposit']);
      newMapping.amount = findHeader(['amount', 'net amount']);
      newMapping.counterparty_name = findHeader(['party', 'beneficiary', 'payer', 'customer']);

      setColumnMapping(newMapping);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to inspect statement');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    setError(null);
    setLoading(true);

    try {
      const payload = {
        bank_account_id: bankAccountId,
        csv_content: csvContent,
        column_mapping: columnMapping,
        opening_balance: openingBalance ? parseFloat(openingBalance) : null,
        closing_balance: closingBalance ? parseFloat(closingBalance) : null
      };

      const res = await onProcess(payload);
      setImportSummary(res);
      setStep(3);
    } catch (err) {
      setError(err.message || 'Failed to process statement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-500/10 text-sky-400 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Import Bank Statement</h2>
              <p className="text-xs text-slate-400">
                Step {step} of 3: {step === 1 ? 'Upload File' : step === 2 ? 'Map Columns' : 'Import Summary'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-sm">
              {error}
            </div>
          )}

          {/* STEP 1: SELECT & UPLOAD */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Target Bank Account *
                </label>
                <select
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                >
                  <option value="">Select a configured bank account</option>
                  {bankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bank_name} - {acc.account_name} ({acc.account_identifier_masked}) [{acc.account_currency}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Opening Balance (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 50000.00"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Closing Balance (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 75000.00"
                    value={closingBalance}
                    onChange={(e) => setClosingBalance(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  Statement CSV File *
                </label>
                <div className="border-2 border-dashed border-slate-700 hover:border-sky-500 rounded-xl p-6 text-center transition-colors">
                  <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-200 font-medium">
                    Upload statement file (.csv, .txt)
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Supports HDFC, ICICI, SBI, Axis, standard CSV and custom formats
                  </p>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                    id="csvFileInput"
                  />
                  <label
                    htmlFor="csvFileInput"
                    className="cursor-pointer px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-lg text-xs font-medium"
                  >
                    Browse Local File
                  </label>
                  {fileName && (
                    <p className="text-xs text-sky-400 mt-3 font-medium">Selected: {fileName}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Or Paste CSV Data Directly
                </label>
                <textarea
                  rows={4}
                  value={csvContent}
                  onChange={(e) => setCsvContent(e.target.value)}
                  placeholder="Date,Description,Reference,Debit,Credit&#10;2026-11-01,Customer Transfer,PAY-000001,,15000.00"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          )}

          {/* STEP 2: COLUMN MAPPING & PREVIEW */}
          {step === 2 && inspectResult && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-800/60 rounded-xl text-xs text-slate-300">
                Found <strong>{inspectResult.headers.length} headers</strong> and{' '}
                <strong>{inspectResult.totalRows} data rows</strong>. Map the columns below to
                standardize your transactions.
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Transaction Date *
                  </label>
                  <select
                    value={columnMapping.transaction_date}
                    onChange={(e) => setColumnMapping({ ...columnMapping, transaction_date: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  >
                    <option value="">Select column</option>
                    {inspectResult.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Description / Narration *
                  </label>
                  <select
                    value={columnMapping.description}
                    onChange={(e) => setColumnMapping({ ...columnMapping, description: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  >
                    <option value="">Select column</option>
                    {inspectResult.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Reference / UTR / Cheque #
                  </label>
                  <select
                    value={columnMapping.reference_number}
                    onChange={(e) => setColumnMapping({ ...columnMapping, reference_number: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  >
                    <option value="">Select column (optional)</option>
                    {inspectResult.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Counterparty / Payer Name
                  </label>
                  <select
                    value={columnMapping.counterparty_name}
                    onChange={(e) => setColumnMapping({ ...columnMapping, counterparty_name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  >
                    <option value="">Select column (optional)</option>
                    {inspectResult.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Credit (Deposit) Amount
                  </label>
                  <select
                    value={columnMapping.credit}
                    onChange={(e) => setColumnMapping({ ...columnMapping, credit: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  >
                    <option value="">Select column</option>
                    {inspectResult.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Debit (Withdrawal) Amount
                  </label>
                  <select
                    value={columnMapping.debit}
                    onChange={(e) => setColumnMapping({ ...columnMapping, debit: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                  >
                    <option value="">Select column</option>
                    {inspectResult.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sample Rows Preview */}
              {inspectResult.previewRows && inspectResult.previewRows.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-xs font-semibold text-slate-400 mb-2">Raw File Sample Preview</h4>
                  <div className="overflow-x-auto border border-slate-800 rounded-lg">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-800/80 text-slate-400">
                        <tr>
                          {inspectResult.headers.slice(0, 5).map((h) => (
                            <th key={h} className="p-2">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {inspectResult.previewRows.slice(0, 3).map((row, idx) => (
                          <tr key={idx}>
                            {inspectResult.headers.slice(0, 5).map((h) => (
                              <td key={h} className="p-2 text-slate-300 font-mono">
                                {row[h]}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: IMPORT SUMMARY */}
          {step === 3 && importSummary && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                <h3 className="text-base font-semibold text-white">Import Complete!</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Statement Reference: <strong>{importSummary.statement?.statement_reference}</strong>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-800">
                  <div className="text-2xl font-bold text-white">{importSummary.importedCount}</div>
                  <div className="text-xs text-slate-400 mt-1">Imported Rows</div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-800">
                  <div className="text-2xl font-bold text-amber-400">{importSummary.duplicateCount}</div>
                  <div className="text-xs text-slate-400 mt-1">Duplicate Rows Skipped</div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-800">
                  <div className="text-2xl font-bold text-rose-400">{importSummary.invalidCount}</div>
                  <div className="text-xs text-slate-400 mt-1">Invalid Rows</div>
                </div>
              </div>

              {importSummary.balanceDiscrepancy && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                  <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    Statement Balance Discrepancy Detected
                  </div>
                  <p className="text-xs text-slate-300">
                    Opening ({importSummary.balanceDiscrepancy.openingBalance}) + Credits (
                    {importSummary.balanceDiscrepancy.totalCredit}) - Debits (
                    {importSummary.balanceDiscrepancy.totalDebit}) did not equal Expected Closing (
                    {importSummary.balanceDiscrepancy.expectedClosing}). Difference:{' '}
                    <strong>{importSummary.balanceDiscrepancy.difference}</strong>.
                  </p>
                </div>
              )}

              {importSummary.invalidRows && importSummary.invalidRows.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-rose-400">Invalid Rows Details</h4>
                  <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                    {importSummary.invalidRows.map((inv, idx) => (
                      <div key={idx} className="p-2 bg-slate-800/80 rounded border border-slate-700">
                        Row #{inv.rowNumber}: <span className="text-rose-300">{inv.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-between items-center p-6 border-t border-slate-800">
          {step > 1 && step < 3 && (
            <button
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium"
            >
              Back
            </button>
          )}
          <div className="ml-auto flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium"
            >
              {step === 3 ? 'Done' : 'Cancel'}
            </button>
            {step === 1 && (
              <button
                onClick={handleInspect}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                {loading ? 'Inspecting...' : 'Next: Map Columns'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {step === 2 && (
              <button
                onClick={handleProcess}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Import Statement'}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
