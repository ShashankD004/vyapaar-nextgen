import React, { useState } from 'react';
import {
  X,
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Copy,
  Layers,
  ArrowRight
} from 'lucide-react';
import { previewProductImport, executeProductImport } from '../../services/api.js';

const SAMPLE_CSV = `sku,name,productType,sellingPrice,purchaseCost,hsnSacCode,currency,trackInventory,reorderLevel
CAUV-SEN-01,Cauvery Precision Sensor S1,good,12500.00,8000.00,85176290,INR,true,20
SHY-PUMP-02,Sahyadri Hydraulic Submersible Pump,good,48500.00,34000.00,84137010,INR,true,10
MLN-COF-01,Malnad Arabica Premium Beans 1kg,good,1200.00,850.00,09012100,INR,true,50
BLG-FORGE-X,Belagavi Heavy Forged Alloy Shaft,good,28000.00,19500.00,73269099,INR,true,15
MYSR-AMC-01,Mysuru Industrial Automation Annual AMC,service,85000.00,,998313,INR,false,`;

function parseCsvToItems(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row');
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const items = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = lines[i].split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((header, idx) => {
      let val = values[idx] !== undefined ? values[idx] : '';
      if (val === '') val = null;
      if (header === 'trackInventory') val = val === 'true' || val === 'TRUE';
      if (header === 'reorderLevel' && val !== null) val = Number(val);
      row[header] = val;
    });
    items.push(row);
  }

  return items;
}

export function ProductImportModal({ isOpen, onClose, token, organizationId, onSuccess }) {
  const [csvContent, setCsvContent] = useState('');
  const [duplicateStrategy, setDuplicateStrategy] = useState('reject_duplicates');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  function handleLoadSample() {
    setCsvContent(SAMPLE_CSV);
    setPreview(null);
    setResult(null);
    setError(null);
  }

  async function handlePreview() {
    setError(null);
    setResult(null);
    try {
      const items = parseCsvToItems(csvContent);
      setLoading(true);
      const res = await previewProductImport(items, token, organizationId);
      setPreview(res.data);
    } catch (err) {
      setError(err.message || 'Failed to generate import preview');
    } finally {
      setLoading(false);
    }
  }

  async function handleExecute() {
    setError(null);
    try {
      const items = parseCsvToItems(csvContent);
      setImporting(true);
      const res = await executeProductImport(items, duplicateStrategy, token, organizationId);
      setResult(res.data);
      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to execute catalog import');
    } finally {
      setImporting(false);
    }
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setCsvContent(String(event.target?.result || ''));
      setPreview(null);
      setResult(null);
      setError(null);
    };
    reader.readAsText(file);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Bulk Product &amp; Service Import</h2>
              <p className="text-xs text-slate-400">
                Upload CSV or paste raw data with duplicate detection &amp; schema validation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-start gap-3 text-sm text-rose-300">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result ? (
            <div className="p-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-4">
              <div className="flex items-center gap-3 text-emerald-300">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                <h3 className="text-lg font-bold">Import Completed Successfully</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  <p className="text-xs text-slate-400">Total Rows</p>
                  <p className="text-xl font-bold text-white mt-1">{result.totalRows}</p>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  <p className="text-xs text-emerald-400">Newly Created</p>
                  <p className="text-xl font-bold text-emerald-300 mt-1">{result.importedCount}</p>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  <p className="text-xs text-sky-400">Updated</p>
                  <p className="text-xl font-bold text-sky-300 mt-1">{result.updatedCount}</p>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  <p className="text-xs text-amber-400">Skipped</p>
                  <p className="text-xl font-bold text-amber-300 mt-1">{result.skippedCount}</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Input section */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-slate-300">
                    Paste CSV Data or Choose File
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Load Karnataka Demo CSV</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border border-slate-700 bg-slate-800 text-sky-400 hover:bg-slate-700 cursor-pointer">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Upload .csv</span>
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <textarea
                  rows={6}
                  value={csvContent}
                  onChange={(e) => setCsvContent(e.target.value)}
                  placeholder="sku,name,productType,sellingPrice,purchaseCost,hsnSacCode..."
                  className="w-full font-mono text-xs px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Policy selector & preview button */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-800 bg-slate-950/60">
                <div className="flex items-center gap-3">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <div>
                    <label className="block text-xs font-semibold text-slate-300">
                      Duplicate SKU Strategy
                    </label>
                    <select
                      value={duplicateStrategy}
                      onChange={(e) => setDuplicateStrategy(e.target.value)}
                      className="mt-1 text-xs px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-slate-200"
                    >
                      <option value="reject_duplicates">Reject Import if Duplicates Exist</option>
                      <option value="skip_existing">Skip Existing SKUs</option>
                      <option value="update_existing">Update Existing SKUs with New Data</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!csvContent.trim() || loading}
                  onClick={handlePreview}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 border border-slate-700 text-sky-300 hover:bg-slate-700 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Preview &amp; Validate</span>
                </button>
              </div>

              {/* Validation Preview Table */}
              {preview && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
                      <p className="text-xs text-slate-400">Total Rows</p>
                      <p className="text-lg font-bold text-white mt-0.5">{preview.totalRows}</p>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
                      <p className="text-xs text-emerald-400">Valid Rows</p>
                      <p className="text-lg font-bold text-emerald-300 mt-0.5">{preview.validCount}</p>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
                      <p className="text-xs text-amber-400">Duplicate SKUs</p>
                      <p className="text-lg font-bold text-amber-300 mt-0.5">{preview.duplicateCount}</p>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
                      <p className="text-xs text-rose-400">Invalid Rows</p>
                      <p className="text-lg font-bold text-rose-300 mt-0.5">{preview.invalidCount}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="px-3 py-2">#</th>
                          <th className="px-3 py-2">SKU</th>
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2">Selling Price</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {preview.rows.map((row) => (
                          <tr key={row.rowNumber} className="hover:bg-slate-800/40">
                            <td className="px-3 py-2 text-slate-500 font-mono">{row.rowNumber}</td>
                            <td className="px-3 py-2 font-mono text-sky-300">{row.sku}</td>
                            <td className="px-3 py-2 text-slate-200">{row.name}</td>
                            <td className="px-3 py-2 text-slate-400 capitalize">{row.productType}</td>
                            <td className="px-3 py-2 font-mono text-slate-200">
                              {row.sellingPrice || '—'}
                            </td>
                            <td className="px-3 py-2">
                              {row.valid ? (
                                row.isDuplicate ? (
                                  <span className="inline-flex items-center gap-1 text-amber-400">
                                    <AlertCircle className="w-3.5 h-3.5" /> Duplicate
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-emerald-400">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                                  </span>
                                )
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-400" title={row.errors.join(', ')}>
                                  <AlertCircle className="w-3.5 h-3.5" /> {row.errors[0]}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            {result ? 'Close' : 'Cancel'}
          </button>

          {!result && preview && (
            <button
              type="button"
              disabled={importing || (duplicateStrategy === 'reject_duplicates' && preview.duplicateCount > 0)}
              onClick={handleExecute}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              <ArrowRight className="w-4 h-4" />
              <span>{importing ? 'Importing Items...' : 'Commit Import'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
