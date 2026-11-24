import React, { useState } from 'react';
import { X, Check, Users, Shield, AlertCircle } from 'lucide-react';
import { replaceUserRoles } from '../../services/api.js';

export function UserAccessManagementModal({
  isOpen,
  onClose,
  member,
  availableRoles = [],
  token = 'mock-token',
  organizationId = 'org-karnataka-001',
  onSuccess
}) {
  const [selectedRoleIds, setSelectedRoleIds] = useState(
    new Set(member?.roles?.map((r) => r.roleId || r.id) || [])
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !member) return null;

  const handleToggleRole = (roleId) => {
    setSelectedRoleIds((prev) => {
      const next = new Set(prev);
      if (next.has(roleId)) next.delete(roleId);
      else next.add(roleId);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedRoleIds.size === 0) {
      setError('Member must hold at least one role in the organization');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await replaceUserRoles(
        member.userId || member.user_id,
        Array.from(selectedRoleIds),
        token,
        organizationId
      );
      if (onSuccess) onSuccess(result.data || result);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update member roles');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div
        data-testid="user-access-modal"
        className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Manage Member Roles</h3>
              <p className="text-xs text-slate-400">
                User: <span className="text-slate-200 font-mono">{member.name || member.userId}</span>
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
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <p className="text-xs text-slate-300">
            Select the active roles assigned to this member. Permissions are automatically calculated across all active role assignments.
          </p>

          <div className="space-y-2">
            {availableRoles.map((role) => {
              const roleId = role.id;
              const isChecked = selectedRoleIds.has(roleId);
              const isOwnerRole = role.role_key === 'business_owner';

              return (
                <label
                  key={roleId}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    isChecked
                      ? 'bg-sky-500/10 border-sky-500/30'
                      : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/80'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggleRole(roleId)}
                    className="mt-1 rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500/30"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{role.display_name}</span>
                      {role.is_system && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-800 text-slate-400 border border-slate-700">
                          SYSTEM
                        </span>
                      )}
                      {isOwnerRole && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          OWNER
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{role.description}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {/* Footer */}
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
              {isSubmitting ? 'Saving...' : 'Save Roles'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
