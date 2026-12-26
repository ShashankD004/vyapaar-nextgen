import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Clock, AlertTriangle, Info, CheckCircle2, X } from 'lucide-react';
import { fetchNotifications, fetchUnreadNotificationCount, markNotificationRead, markAllNotificationsRead } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const MOCK_BELL_ALERTS = [
  {
    id: 'notif-mock-bell-01',
    title: 'Urgent: Invoice Overdue',
    message: 'Invoice INV-2026-0089 for Demo Cauvery Components (₹4,50,000) is 15 days overdue.',
    category: 'billing',
    priority: 'URGENT',
    status: 'UNREAD',
    action_url: '/invoices',
    created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString()
  },
  {
    id: 'notif-mock-bell-02',
    title: 'Payment Received',
    message: 'NEFT credit ₹2,10,000 received from Demo Sahyadri Engineering via Canara Bank.',
    category: 'payments',
    priority: 'NORMAL',
    status: 'UNREAD',
    action_url: '/payments',
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString()
  },
  {
    id: 'notif-mock-bell-03',
    title: 'Promise to Pay Logged',
    message: 'Nandini Shetty recorded promise to settle ₹1,20,000 by Demo Malnad Agro Traders.',
    category: 'collections',
    priority: 'HIGH',
    status: 'UNREAD',
    action_url: '/collections',
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString()
  }
];

export function NotificationBell({ token, organizationId }) {
  const { token: authToken, activeOrgId } = useAuth();
  const effectiveToken = token || authToken;
  const effectiveOrgId = organizationId || activeOrgId;
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(effectiveToken ? 0 : 3);
  const [recentNotifications, setRecentNotifications] = useState(effectiveToken ? [] : MOCK_BELL_ALERTS);
  const dropdownRef = useRef(null);

  const loadNotifications = async () => {
    if (!effectiveToken || !effectiveOrgId) return;
    try {
      const [countRes, listRes] = await Promise.all([
        fetchUnreadNotificationCount(effectiveToken, effectiveOrgId),
        fetchNotifications({ limit: 5, status: 'UNREAD' }, effectiveToken, effectiveOrgId)
      ]);
      if (typeof countRes?.unreadCount === 'number') {
        setUnreadCount(countRes.unreadCount);
      }
      if (Array.isArray(listRes?.data) && listRes.data.length > 0) {
        setRecentNotifications(listRes.data);
      }
    } catch {
      // Fallback to mock alerts on dev/offline
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [effectiveToken, effectiveOrgId]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await markNotificationRead(id, effectiveToken, effectiveOrgId);
    } catch {
      // local fallback
    }
    setRecentNotifications(prev => prev.filter(n => n.id !== id));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(effectiveToken, effectiveOrgId);
    } catch {
      // local fallback
    }
    setRecentNotifications([]);
    setUnreadCount(0);
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'URGENT':
        return <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" title="Urgent" />;
      case 'HIGH':
        return <span className="inline-block w-2 h-2 rounded-full bg-amber-500" title="High" />;
      case 'LOW':
        return <span className="inline-block w-2 h-2 rounded-full bg-slate-500" title="Low" />;
      default:
        return <span className="inline-block w-2 h-2 rounded-full bg-sky-500" title="Normal" />;
    }
  };

  return (
    <div className="relative inline-block" ref={dropdownRef} data-testid="notification-bell-container">
      <button
        type="button"
        data-testid="notification-bell-btn"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40"
        title="Notifications"
        aria-label="Open notifications dropdown"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            data-testid="unread-count-badge"
            className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold font-mono leading-none"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          data-testid="notifications-dropdown"
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-white">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                data-testid="mark-all-read-btn"
                className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
              >
                <Check className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>

          {/* Alert items */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60">
            {recentNotifications.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500/40" />
                <span>You're all caught up! No unread notifications.</span>
              </div>
            ) : (
              recentNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="p-3 hover:bg-slate-800/40 transition-colors flex items-start gap-3 group"
                >
                  <div className="mt-1 flex items-center justify-center">
                    {getPriorityBadge(notif.priority)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {notif.title}
                      </span>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">
                        {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">
                      {notif.message}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5">
                      {notif.action_url && (
                        <Link
                          to={notif.action_url}
                          onClick={() => setIsOpen(false)}
                          className="text-[11px] text-sky-400 hover:text-sky-300 font-medium"
                        >
                          View Details &rarr;
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleMarkAsRead(notif.id, e)}
                        className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors ml-auto flex items-center gap-0.5"
                        title="Mark as read"
                      >
                        <Check className="w-3 h-3" /> Read
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-slate-950/80 border-t border-slate-800 text-center">
            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs text-slate-300 hover:text-sky-400 font-medium transition-colors inline-block"
            >
              Go to Notification Center &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
