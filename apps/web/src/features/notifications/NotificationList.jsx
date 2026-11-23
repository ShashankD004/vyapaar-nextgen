import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Archive, ExternalLink, AlertCircle, Clock, BellOff, ShieldAlert, CreditCard, FileText, Scale, MessageSquare, Sparkles } from 'lucide-react';

export function NotificationList({
  notifications = [],
  activeTab = 'all',
  activeCategory = 'all',
  onMarkRead,
  onArchive
}) {
  const getCategoryIcon = (category) => {
    switch (category) {
      case 'billing':
        return <FileText className="w-4 h-4 text-sky-400" />;
      case 'payments':
        return <CreditCard className="w-4 h-4 text-emerald-400" />;
      case 'reconciliation':
        return <Scale className="w-4 h-4 text-purple-400" />;
      case 'collections':
        return <ShieldAlert className="w-4 h-4 text-amber-400" />;
      case 'communications':
        return <MessageSquare className="w-4 h-4 text-cyan-400" />;
      case 'intelligence':
        return <Sparkles className="w-4 h-4 text-indigo-400" />;
      case 'security':
        return <AlertCircle className="w-4 h-4 text-rose-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-slate-400" />;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'URGENT':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse">
            URGENT
          </span>
        );
      case 'HIGH':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium font-mono uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
            HIGH
          </span>
        );
      case 'LOW':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium font-mono uppercase bg-slate-700 text-slate-400 border border-slate-600">
            LOW
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium font-mono uppercase bg-sky-500/20 text-sky-400 border border-sky-500/30">
            NORMAL
          </span>
        );
    }
  };

  const filteredNotifications = notifications.filter((notif) => {
    if (activeTab === 'unread' && notif.status !== 'UNREAD') return false;
    if (activeTab === 'archived' && notif.status !== 'ARCHIVED') return false;
    if (activeTab === 'all' && notif.status === 'ARCHIVED') return false; // Default 'all' hides archived
    if (activeCategory !== 'all' && notif.category !== activeCategory) return false;
    return true;
  });

  if (filteredNotifications.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 mb-3">
          <BellOff className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-200">No Notifications</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          {activeTab === 'unread'
            ? 'No unread notifications at the moment. All caught up!'
            : activeTab === 'archived'
            ? 'No archived notifications found.'
            : 'No notifications match the selected category filter.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="notification-items-list">
      {filteredNotifications.map((notif) => {
        const isUnread = notif.status === 'UNREAD';
        return (
          <div
            key={notif.id}
            data-testid={`notification-item-${notif.id}`}
            className={`p-4 rounded-xl border transition-all ${
              isUnread
                ? 'bg-slate-900/90 border-sky-500/30 shadow-lg shadow-sky-500/5'
                : 'bg-slate-900/50 border-slate-800/80 opacity-80 hover:opacity-100'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 p-2 rounded-lg bg-slate-800/80 border border-slate-700/60">
                  {getCategoryIcon(notif.category)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-white">{notif.title}</h4>
                    {getPriorityBadge(notif.priority)}
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-slate-800 border border-slate-700">
                      {notif.category}
                    </span>
                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-sky-400" title="Unread" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {notif.message}
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {new Date(notif.created_at).toLocaleString()}
                    </span>
                    {notif.action_url && (
                      <Link
                        to={notif.action_url}
                        className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
                      >
                        <ExternalLink className="w-3 h-3" /> View Target
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 self-end sm:self-start">
                {isUnread && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(notif.id)}
                    className="px-2.5 py-1 text-xs rounded-lg bg-slate-800 hover:bg-sky-500/20 text-slate-300 hover:text-sky-300 border border-slate-700 hover:border-sky-500/30 transition-colors flex items-center gap-1.5"
                    title="Mark as read"
                  >
                    <Check className="w-3.5 h-3.5" /> Read
                  </button>
                )}
                {notif.status !== 'ARCHIVED' && (
                  <button
                    type="button"
                    onClick={() => onArchive(notif.id)}
                    className="px-2.5 py-1 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
                    title="Archive"
                  >
                    <Archive className="w-3.5 h-3.5" /> Archive
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
