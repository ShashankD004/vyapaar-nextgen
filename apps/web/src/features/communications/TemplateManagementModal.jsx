import React, { useState } from 'react';
import { X, FileText, Plus, Check } from 'lucide-react';

export function TemplateManagementModal({ isOpen, onClose, templates = [], onCreateTemplate }) {
  const [activeTab, setActiveTab] = useState('list');
  const [templateCode, setTemplateCode] = useState('');
  const [channel, setChannel] = useState('sms');
  const [language, setLanguage] = useState('kn');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await onCreateTemplate({
        template_code: templateCode,
        channel,
        language,
        subject_template: channel === 'email' ? subject : undefined,
        body_template: body,
        category: 'transactional'
      });
      setActiveTab('list');
      setTemplateCode('');
      setBody('');
      setSubject('');
    } catch (err) {
      alert(err.message || 'Failed to create template');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-semibold text-white">Multilingual Communication Templates</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 border-b border-slate-800 flex gap-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab('list')}
            className={`pb-2 border-b-2 transition-colors ${
              activeTab === 'list' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Seeded Templates ({templates.length})
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`pb-2 border-b-2 transition-colors ${
              activeTab === 'create' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            + Create Template
          </button>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {activeTab === 'list' ? (
            <div className="space-y-3">
              {templates.length === 0 ? (
                <p className="text-slate-400 text-xs">No custom templates found. Default system templates active.</p>
              ) : (
                templates.map((tpl) => (
                  <div key={tpl.id} className="p-3 bg-slate-800/40 rounded-lg border border-slate-700/50 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-sky-400">{tpl.template_code}</span>
                      <div className="flex gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-slate-700 font-mono text-[10px] uppercase text-slate-300">
                          {tpl.channel}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 font-mono text-[10px] uppercase">
                          {tpl.language}
                        </span>
                      </div>
                    </div>
                    {tpl.subject_template && (
                      <p className="text-slate-200 font-medium">{tpl.subject_template}</p>
                    )}
                    <p className="text-slate-400 text-[11px] whitespace-pre-wrap">{tpl.body_template}</p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Code</label>
                  <input
                    type="text"
                    required
                    placeholder="INVOICE_OVERDUE_ALERT"
                    value={templateCode}
                    onChange={(e) => setTemplateCode(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white"
                  >
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Language</label>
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

              {channel === 'email' && (
                <div>
                  <label className="block text-slate-300 mb-1">Subject Template</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Invoice {{invoiceNumber}} Payment Notice"
                    className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-300 mb-1">Body Template (use {'{{variableName}}'} syntax)</label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Dear {{customerName}}, your payment of ₹{{amount}} is requested by {{dueDate}}."
                  className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-3 py-1.5 rounded bg-slate-800 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 rounded bg-sky-600 text-white hover:bg-sky-500"
                >
                  {submitting ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
