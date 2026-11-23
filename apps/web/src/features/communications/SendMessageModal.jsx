import React, { useState } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';

const SAMPLE_INDIAN_RECIPIENTS = [
  {
    name: 'Kavya Hegde',
    company: 'Demo Cauvery Components',
    email: 'kavya.hegde@cauvery-components.example.com',
    phone: '+919845011111'
  },
  {
    name: 'Raghavendra Gowda',
    company: 'Demo Namma Industrial Supplies',
    email: 'raghavendra.gowda@namma-industrial.example.com',
    phone: '+919845022222'
  },
  {
    name: 'Nandini Shetty',
    company: 'Demo Sahyadri Engineering Works',
    email: 'nandini.shetty@sahyadri-eng.example.com',
    phone: '+919845033333'
  },
  {
    name: 'Harish Gowda',
    company: 'Demo Malnad Agro Traders',
    email: 'harish.gowda@malnad-agro.example.com',
    phone: '+919845044444'
  }
];

export function SendMessageModal({ isOpen, onClose, onSend, templates = [] }) {
  const [channel, setChannel] = useState('sms');
  const [language, setLanguage] = useState('kn');
  const [category, setCategory] = useState('transactional');
  const [selectedRecipientIdx, setSelectedRecipientIdx] = useState(0);
  const [recipientName, setRecipientName] = useState(SAMPLE_INDIAN_RECIPIENTS[0].name);
  const [recipientTarget, setRecipientTarget] = useState(SAMPLE_INDIAN_RECIPIENTS[0].phone);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templateCode, setTemplateCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleRecipientSelect = (idx) => {
    setSelectedRecipientIdx(idx);
    const rec = SAMPLE_INDIAN_RECIPIENTS[idx];
    setRecipientName(rec.name);
    setRecipientTarget(channel === 'email' ? rec.email : rec.phone);
  };

  const handleChannelChange = (newChannel) => {
    setChannel(newChannel);
    const rec = SAMPLE_INDIAN_RECIPIENTS[selectedRecipientIdx];
    setRecipientTarget(newChannel === 'email' ? rec.email : rec.phone);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);

      const payload = {
        channel,
        language,
        category,
        recipient_name: recipientName,
        recipient_target: recipientTarget,
        subject: channel === 'email' ? subject || 'Payment Notification' : undefined,
        body: body || 'Dear Customer, your invoice is processed. Thank you for your business.',
        metadata: {
          organization_name: 'Demo Sahyadri Engineering Works',
          compliance_confirmed: true
        }
      };

      if (templateCode) {
        payload.template_code = templateCode;
        payload.variables = {
          customerName: recipientName,
          organizationName: 'Demo Sahyadri Engineering Works',
          invoiceNumber: 'INV-2026-0042',
          totalAmount: '45,000.00'
        };
      }

      await onSend(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to dispatch message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-semibold text-white">Compose & Dispatch Notification</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Channel and Language */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Channel</label>
              <select
                value={channel}
                onChange={(e) => handleChannelChange(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="sms">SMS (TRAI DND Compliant)</option>
                <option value="email">Email (Rich HTML / Text)</option>
                <option value="whatsapp">WhatsApp Business</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
          </div>

          {/* Quick Select Indian Recipient */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Select Contact (Fictional Karnataka/Indian Businesses)</label>
            <select
              value={selectedRecipientIdx}
              onChange={(e) => handleRecipientSelect(Number(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            >
              {SAMPLE_INDIAN_RECIPIENTS.map((rec, idx) => (
                <option key={idx} value={idx}>
                  {rec.name} — {rec.company}
                </option>
              ))}
            </select>
          </div>

          {/* Recipient Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Recipient Name</label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {channel === 'email' ? 'Email Address' : 'Phone (+91 E.164)'}
              </label>
              <input
                type="text"
                value={recipientTarget}
                onChange={(e) => setRecipientTarget(e.target.value)}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
            </div>
          </div>

          {channel === 'email' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email Subject</label>
              <input
                type="text"
                value={subject}
                placeholder="e.g. Payment Reminder from Demo Sahyadri Engineering"
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          )}

          {/* Message Content */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Message Content</label>
            <textarea
              rows={4}
              value={body}
              placeholder={
                language === 'kn'
                  ? 'ಗೌರವಾನ್ವಿತ ಗ್ರಾಹಕರೇ, ನಿಮ್ಮ ಇನ್‌ವಾಯ್ಸ್ ಬಾಕಿ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಪಾವತಿಸಲು ವಿನಂತಿ.'
                  : 'Dear customer, please review your pending invoice statement. Thank you.'
              }
              onChange={(e) => setBody(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-50 flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Dispatching...' : 'Send Notification'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
