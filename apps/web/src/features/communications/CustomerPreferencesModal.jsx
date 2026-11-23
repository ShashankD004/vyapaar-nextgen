import React, { useState } from 'react';
import { X, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';

export function CustomerPreferencesModal({ isOpen, onClose, onUpdatePreference }) {
  const [customerId, setCustomerId] = useState('cust-kavya-001');
  const [customerName, setCustomerName] = useState('Kavya Hegde');
  const [preferredChannel, setPreferredChannel] = useState('sms');
  const [language, setLanguage] = useState('kn');
  const [allowPromotional, setAllowPromotional] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setMessage(null);

      await onUpdatePreference({
        customer_id: customerId,
        customer_name: customerName,
        preferred_channel: preferredChannel,
        preferred_language: language,
        allow_promotional: allowPromotional,
        consent_status: 'opted_in',
        quiet_hours_enabled: true
      });

      setMessage('Customer communication preferences updated successfully.');
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      alert(err.message || 'Failed to update preferences');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-semibold text-white">Customer Consent & Preferences</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {message && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
              {message}
            </div>
          )}

          <div>
            <label className="block text-slate-300 mb-1">Customer / Contact Name</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 mb-1">Preferred Channel</label>
              <select
                value={preferredChannel}
                onChange={(e) => setPreferredChannel(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white"
              >
                <option value="sms">SMS</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Preferred Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white"
              >
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPromotional}
                onChange={(e) => setAllowPromotional(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-sky-500"
              />
              <span className="text-slate-200">Allow Promotional Reminders (TRAI DND Opt-in)</span>
            </label>
            <p className="text-[11px] text-slate-400">
              When disabled, only strictly transactional messages (e.g. payment confirmations, receipts) will be delivered.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-3 py-1.5 rounded bg-sky-600 text-white hover:bg-sky-500"
            >
              {submitting ? 'Updating...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
