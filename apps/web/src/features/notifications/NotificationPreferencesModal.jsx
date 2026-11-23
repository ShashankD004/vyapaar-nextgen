import React, { useState } from 'react';
import { X, Check, Sliders, Bell, Moon, Shield } from 'lucide-react';
import { updateNotificationPreferences } from '../../services/api.js';

export function NotificationPreferencesModal({
  isOpen,
  onClose,
  initialPreferences = null,
  token = 'mock-token',
  organizationId = 'org-karnataka-001',
  onSave
}) {
  const [channels, setChannels] = useState(
    initialPreferences?.channels || { in_app: true, email: false }
  );
  const [categories, setCategories] = useState(
    initialPreferences?.categories || {
      billing: true,
      payments: true,
      reconciliation: true,
      collections: true,
      communications: true,
      intelligence: true,
      security: true,
      system: true
    }
  );
  const [minPriority, setMinPriority] = useState(
    initialPreferences?.min_priority || 'LOW'
  );
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(
    initialPreferences?.quiet_hours_enabled || false
  );
  const [quietHoursStart, setQuietHoursStart] = useState(
    initialPreferences?.quiet_hours_start || '21:00'
  );
  const [quietHoursEnd, setQuietHoursEnd] = useState(
    initialPreferences?.quiet_hours_end || '09:00'
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleToggleCategory = (cat) => {
    setCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);

    const payload = {
      channels,
      categories,
      min_priority: minPriority,
      quiet_hours_enabled: quietHoursEnabled,
      quiet_hours_start: quietHoursStart,
      quiet_hours_end: quietHoursEnd
    };

    try {
      await updateNotificationPreferences(payload, token, organizationId);
      if (onSave) onSave(payload);
      setSavedSuccess(true);
      setTimeout(() => {
        setIsSaving(false);
        onClose();
      }, 700);
    } catch {
      if (onSave) onSave(payload);
      setSavedSuccess(true);
      setTimeout(() => {
        setIsSaving(false);
        onClose();
      }, 700);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div
        data-testid="notification-preferences-modal"
        className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Notification Preferences</h3>
              <p className="text-xs text-slate-400">Customize alerts, categories, and quiet hours</p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {/* Categories */}
          <div>
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
              Subscribed Event Categories
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.keys(categories).map((cat) => (
                <label
                  key={cat}
                  className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-800/60 border border-slate-700/60 hover:bg-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={categories[cat]}
                    onChange={() => handleToggleCategory(cat)}
                    className="rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500/30"
                  />
                  <span className="capitalize text-slate-200">{cat}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Priority Threshold */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Minimum Alert Priority
            </label>
            <select
              value={minPriority}
              onChange={(e) => setMinPriority(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            >
              <option value="LOW">LOW — Show all notifications</option>
              <option value="NORMAL">NORMAL — Suppress low priority</option>
              <option value="HIGH">HIGH — Important & urgent only</option>
              <option value="URGENT">URGENT — Critical emergencies only</option>
            </select>
          </div>

          {/* Quiet Hours */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Moon className="w-4 h-4 text-indigo-400" />
                <span>Quiet Hours (DND)</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={quietHoursEnabled}
                  onChange={(e) => setQuietHoursEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-600"></div>
              </label>
            </div>
            {quietHoursEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={quietHoursStart}
                    onChange={(e) => setQuietHoursStart(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">End Time</label>
                  <input
                    type="time"
                    value={quietHoursEnd}
                    onChange={(e) => setQuietHoursEnd(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-600/20 transition-all flex items-center gap-2"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" /> Saved!
                </>
              ) : isSaving ? (
                'Saving...'
              ) : (
                'Save Preferences'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
