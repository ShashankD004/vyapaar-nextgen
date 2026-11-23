import React from 'react';
import { Mail, MessageSquare, Smartphone, Eye, XCircle } from 'lucide-react';

export function MessageHistoryTable({ messages = [], onSelectMessage, onCancelMessage }) {
  if (messages.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
        <p className="text-slate-400 text-sm">No communication requests recorded yet.</p>
      </div>
    );
  }

  const getChannelIcon = (channel) => {
    switch (channel) {
      case 'email':
        return <Mail className="w-4 h-4 text-sky-400" />;
      case 'sms':
        return <Smartphone className="w-4 h-4 text-amber-400" />;
      case 'whatsapp':
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      default:
        return <Mail className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'delivered':
        return <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Delivered</span>;
      case 'sent':
        return <span className="px-2 py-0.5 rounded text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">Sent</span>;
      case 'failed':
        return <span className="px-2 py-0.5 rounded text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">Failed</span>;
      case 'queued':
        return <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">Queued</span>;
      case 'cancelled':
        return <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-700 text-slate-400">Cancelled</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-300">{status}</span>;
    }
  };

  const getLangBadge = (lang) => {
    const labels = { en: 'EN', kn: 'KN (ಕನ್ನಡ)', hi: 'HI (हिन्दी)' };
    return (
      <span className="font-mono text-xs px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded border border-slate-700">
        {labels[lang] || lang}
      </span>
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/60 text-slate-400 uppercase tracking-wider font-mono border-b border-slate-800">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Recipient</th>
              <th className="px-4 py-3">Language</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Dispatched At</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {messages.map((msg) => (
              <tr key={msg.id} className="hover:bg-slate-800/40 transition-colors">
                <td className="px-4 py-3 font-mono font-medium text-sky-400">
                  {msg.request_reference}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    {getChannelIcon(msg.channel)}
                    <span className="capitalize">{msg.channel}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <div className="font-medium text-white">{msg.recipient_name || 'Contact'}</div>
                    <div className="text-slate-400 font-mono text-[11px]">{msg.recipient_target}</div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {getLangBadge(msg.language || 'en')}
                </td>
                <td className="px-4 py-3 capitalize text-slate-400">
                  {msg.category || msg.communication_type || 'standard'}
                </td>
                <td className="px-4 py-3">
                  {getStatusBadge(msg.status)}
                </td>
                <td className="px-4 py-3 text-slate-400 font-mono">
                  {msg.sent_at || msg.created_at ? new Date(msg.sent_at || msg.created_at).toLocaleString('en-IN') : '—'}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  {onSelectMessage && (
                    <button
                      onClick={() => onSelectMessage(msg)}
                      className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                      title="View details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  )}
                  {onCancelMessage && (msg.status === 'queued' || msg.status === 'pending') && (
                    <button
                      onClick={() => onCancelMessage(msg.id)}
                      className="p-1 text-rose-400 hover:text-rose-300 rounded hover:bg-rose-500/10"
                      title="Cancel dispatch"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
