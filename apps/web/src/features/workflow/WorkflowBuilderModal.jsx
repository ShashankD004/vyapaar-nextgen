import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';

export function WorkflowBuilderModal({ isOpen, onClose, onSubmit, isSubmitting }) {
  const [code, setCode] = useState('custom_credit_approval');
  const [name, setName] = useState('Custom Credit Approval');
  const [domain, setDomain] = useState('credit_notes');
  const [steps, setSteps] = useState([
    {
      stepKey: 'finance_check',
      stepName: 'Finance Manager Review',
      stepType: 'approval',
      assignedRole: 'finance_manager',
      slaHours: 24,
      conditionOp: 'gte',
      conditionField: 'amount',
      conditionValue: '10000'
    }
  ]);

  if (!isOpen) return null;

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        stepKey: `step_${prev.length + 1}`,
        stepName: `Approval Step ${prev.length + 1}`,
        stepType: 'approval',
        assignedRole: 'business_owner',
        slaHours: 24,
        conditionOp: '',
        conditionField: '',
        conditionValue: ''
      }
    ]);
  };

  const updateStep = (index, field, value) => {
    setSteps((prev) => prev.map((s, idx) => (idx === index ? { ...s, [field]: value } : s)));
  };

  const removeStep = (index) => {
    setSteps((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formattedSteps = steps.map((s) => ({
      stepKey: s.stepKey,
      stepName: s.stepName,
      stepType: s.stepType,
      assignedRole: s.stepType === 'domain_action' ? undefined : s.assignedRole,
      slaHours: s.stepType === 'domain_action' ? undefined : Number(s.slaHours || 24),
      condition:
        s.conditionOp && s.conditionField
          ? { op: s.conditionOp, field: s.conditionField, value: s.conditionValue }
          : undefined
    }));
    onSubmit?.({ code, name, domain, steps: formattedSteps });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Create / Version Workflow Definition</h3>
          <button type="button" onClick={onClose} aria-label="Close builder" className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1" htmlFor="wf-code">Code</label>
              <input
                id="wf-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1" htmlFor="wf-name">Name</label>
              <input
                id="wf-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1" htmlFor="wf-domain">Domain</label>
              <select
                id="wf-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              >
                <option value="credit_notes">Credit Notes</option>
                <option value="invoices">Invoices</option>
                <option value="payments">Payments</option>
                <option value="collections">Collections</option>
                <option value="reporting">Reporting</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Structured Steps (Declarative Rules)</span>
              <button
                type="button"
                onClick={addStep}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-sky-400"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            {steps.map((step, idx) => (
              <div key={idx} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-400">Step {idx + 1}</span>
                  {steps.length > 1 && (
                    <button type="button" onClick={() => removeStep(idx)} className="text-rose-400 hover:text-rose-300">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={step.stepName}
                    onChange={(e) => updateStep(idx, 'stepName', e.target.value)}
                    placeholder="Step Name"
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white"
                  />
                  <select
                    value={step.assignedRole}
                    onChange={(e) => updateStep(idx, 'assignedRole', e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white"
                  >
                    <option value="finance_manager">Finance Manager</option>
                    <option value="business_owner">Business Owner</option>
                    <option value="collections_manager">Collections Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                  <input
                    type="number"
                    value={step.slaHours}
                    onChange={(e) => updateStep(idx, 'slaHours', e.target.value)}
                    placeholder="SLA Hours"
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-200">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
            >
              {isSubmitting ? 'Saving...' : 'Save Definition'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
