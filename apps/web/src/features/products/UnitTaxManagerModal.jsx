import React, { useState } from 'react';
import { X, Scale, Percent } from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

export function UnitTaxManagerModal({
  isOpen,
  onClose,
  units,
  taxCategories,
  onCreateUnit,
  onCreateTaxCategory
}) {
  const [unitForm, setUnitForm] = useState({ code: '', name: '' });
  const [taxForm, setTaxForm] = useState({
    code: '',
    name: '',
    taxRate: '',
    taxType: 'custom'
  });
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  async function handleAddUnit(e) {
    e.preventDefault();
    setError(null);
    try {
      await onCreateUnit({
        code: unitForm.code.trim().toUpperCase(),
        name: unitForm.name.trim()
      });
      setUnitForm({ code: '', name: '' });
    } catch (err) {
      setError(err.message || 'Failed to add unit');
    }
  }

  async function handleAddTax(e) {
    e.preventDefault();
    setError(null);
    try {
      await onCreateTaxCategory({
        code: taxForm.code.trim().toUpperCase(),
        name: taxForm.name.trim(),
        taxRate: Number(taxForm.taxRate),
        taxType: taxForm.taxType
      });
      setTaxForm({ code: '', name: '', taxRate: '', taxType: 'custom' });
    } catch (err) {
      setError(err.message || 'Failed to add tax category');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Units &amp; GST Tax Categories</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Units Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Scale className="w-4 h-4 text-sky-400" />
                <span>Units of Measurement</span>
              </div>

              <Can permission={PERMISSIONS.PRODUCTS_UNITS_MANAGE}>
                <form onSubmit={handleAddUnit} className="flex gap-2">
                  <input
                    required
                    type="text"
                    value={unitForm.code}
                    onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value.toUpperCase() })}
                    placeholder="Code (e.g. SEAT)"
                    className="w-24 px-2.5 py-1.5 text-xs font-mono bg-slate-950 border border-slate-800 rounded text-white"
                  />
                  <input
                    required
                    type="text"
                    value={unitForm.name}
                    onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                    placeholder="Name (e.g. User Seats)"
                    className="flex-1 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold rounded bg-sky-500 text-slate-950 hover:bg-sky-400"
                  >
                    Add
                  </button>
                </form>
              </Can>

              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {(units || []).map((u) => (
                  <div
                    key={u.id}
                    className="px-3 py-2 rounded border border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-sky-300">{u.code}</span>
                      <span className="ml-2 text-slate-300">{u.name}</span>
                    </div>
                    {u.is_system && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        System
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Tax Categories Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Percent className="w-4 h-4 text-emerald-400" />
                <span>Tax Slabs &amp; Categories</span>
              </div>

              <Can permission={PERMISSIONS.PRODUCTS_TAX_MANAGE}>
                <form onSubmit={handleAddTax} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      required
                      type="text"
                      value={taxForm.code}
                      onChange={(e) => setTaxForm({ ...taxForm, code: e.target.value.toUpperCase() })}
                      placeholder="Code (CESS_1)"
                      className="w-28 px-2.5 py-1.5 text-xs font-mono bg-slate-950 border border-slate-800 rounded text-white"
                    />
                    <input
                      required
                      type="text"
                      value={taxForm.name}
                      onChange={(e) => setTaxForm({ ...taxForm, name: e.target.value })}
                      placeholder="Display name"
                      className="flex-1 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={taxForm.taxRate}
                      onChange={(e) => setTaxForm({ ...taxForm, taxRate: e.target.value })}
                      placeholder="Rate %"
                      className="w-28 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded text-white"
                    />
                    <select
                      value={taxForm.taxType}
                      onChange={(e) => setTaxForm({ ...taxForm, taxType: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded text-slate-200"
                    >
                      <option value="gst">GST</option>
                      <option value="custom">Custom</option>
                      <option value="exempt">Exempt</option>
                      <option value="zero_rated">Zero Rated</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-semibold rounded bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                    >
                      Add
                    </button>
                  </div>
                </form>
              </Can>

              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {(taxCategories || []).map((t) => (
                  <div
                    key={t.id}
                    className="px-3 py-2 rounded border border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white">{t.name}</span>
                      <span className="ml-2 text-slate-400">({t.tax_rate}%)</span>
                    </div>
                    {t.is_system && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        System
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
