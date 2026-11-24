import React, { useState } from 'react';
import { X, Check, Shield, AlertCircle } from 'lucide-react';
import { createCustomRole } from '../../services/api.js';

export function CustomRoleModal({
  isOpen,
  onClose,
  allPermissions = [],
  token = 'mock-token',
  organizationId = 'org-karnataka-001',
  onSuccess
}) {
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleTogglePermission = (key) => {
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleAllInModule = (modulePermissions) => {
    const allSelected = modulePermissions.every((p) => selectedPermissions.has(p.permission_key));
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      for (const p of modulePermissions) {
        if (allSelected) next.delete(p.permission_key);
        else next.add(p.permission_key);
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Role display name is required');
      return;
    }
    if (selectedPermissions.size === 0) {
      setError('Select at least one permission for this custom role');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        displayName: displayName.trim(),
        description: description.trim(),
        permissions: Array.from(selectedPermissions)
      };

      const result = await createCustomRole(payload, token, organizationId);
      if (onSuccess) onSuccess(result.data || result);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create custom role');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Group permissions by module
  const permissionsByModule = allPermissions.reduce((acc, p) => {
    const mod = p.module || 'other';
    if (!acc[mod]) acc[mod] = [];
    acc[mod].push(p);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div
        data-testid="custom-role-modal"
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Create Custom Role</h3>
              <p className="text-xs text-slate-400">
                Define an organization-scoped role with granular capability permissions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Role Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Karnataka Operations Lead, Senior Tax Auditor"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              placeholder="Describe the duties, responsibilities, and scope of this role..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Select Permissions ({selectedPermissions.size} selected)
              </label>
            </div>

            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {Object.keys(permissionsByModule).map((mod) => {
                const perms = permissionsByModule[mod];
                const allSelected = perms.every((p) => selectedPermissions.has(p.permission_key));
                return (
                  <div key={mod} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/60">
                      <span className="text-xs font-bold text-sky-400 capitalize">{mod}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleAllInModule(perms)}
                        className="text-[11px] text-slate-400 hover:text-sky-300 font-medium"
                      >
                        {allSelected ? 'Deselect All' : 'Select All'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {perms.map((p) => (
                        <label
                          key={p.permission_key}
                          className="flex items-start gap-2 p-1.5 rounded-lg hover:bg-slate-800/50 cursor-pointer text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPermissions.has(p.permission_key)}
                            onChange={() => handleTogglePermission(p.permission_key)}
                            className="mt-0.5 rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500/30"
                          />
                          <div>
                            <span className="font-mono text-[11px] text-slate-200 block">
                              {p.permission_key}
                            </span>
                            <span className="text-[10px] text-slate-400 leading-tight block">
                              {p.description}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-600/20 transition-all flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? 'Creating Role...' : 'Create Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
