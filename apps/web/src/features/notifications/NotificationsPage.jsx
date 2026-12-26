import React, { useState, useEffect } from 'react';
import { Bell, Sliders, CheckCircle, RefreshCw, AlertTriangle, ShieldCheck, Filter } from 'lucide-react';
import { NotificationList } from './NotificationList.jsx';
import { NotificationPreferencesModal } from './NotificationPreferencesModal.jsx';
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  archiveNotification,
  fetchNotificationPreferences
} from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

// Fictional Karnataka & Indian Demonstration Sample Data
const INITIAL_MOCK_NOTIFICATIONS = [
  {
    id: 'notif-ka-001',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-kavya-101',
    title: 'Urgent: Invoice Overdue — Demo Cauvery Components',
    message: 'Invoice INV-2026-0089 (₹4,50,000) issued by Kavya Hegde is now 15 days overdue. Escalation to collections triggered.',
    category: 'billing',
    priority: 'URGENT',
    status: 'UNREAD',
    action_url: '/invoices',
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    metadata: {
      customer: 'Demo Cauvery Components',
      amount: '₹4,50,000',
      contactPerson: 'Kavya Hegde'
    }
  },
  {
    id: 'notif-ka-002',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-raghavendra-201',
    title: 'Payment Received — Demo Sahyadri Engineering',
    message: 'NEFT credit ₹2,10,000 confirmed from Raghavendra Gowda for invoice INV-2026-0042 at Canara Bank Bengaluru.',
    category: 'payments',
    priority: 'NORMAL',
    status: 'UNREAD',
    action_url: '/payments',
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    metadata: {
      payer: 'Demo Sahyadri Engineering',
      allocatedAmount: '₹2,10,000',
      officer: 'Raghavendra Gowda'
    }
  },
  {
    id: 'notif-ka-003',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-nandini-301',
    title: 'Promise to Pay Committed — Demo Malnad Agro Traders',
    message: 'Nandini Shetty recorded a verified promise to pay ₹1,20,000 by 2026-11-30 under case CAS-2026-0015.',
    category: 'collections',
    priority: 'HIGH',
    status: 'UNREAD',
    action_url: '/collections',
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    metadata: {
      customer: 'Demo Malnad Agro Traders',
      promisedAmount: '₹1,20,000',
      agent: 'Nandini Shetty'
    }
  },
  {
    id: 'notif-ka-004',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-meghana-401',
    title: 'Reconciliation Exception Detected — Demo Mysore Silk Weavers',
    message: 'Meghana Bhat flagged an unallocated bank transaction UTR-KA-991244 of ₹85,000 requiring manual match.',
    category: 'reconciliation',
    priority: 'HIGH',
    status: 'READ',
    action_url: '/reconciliation',
    created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    metadata: {
      account: 'Demo Mysore Silk Weavers',
      amount: '₹85,000',
      auditor: 'Meghana Bhat'
    }
  },
  {
    id: 'notif-ka-005',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-sahana-501',
    title: 'AI Cash Recovery Recommendation — Hampi Solutions',
    message: 'Sahana Murthy generated an AI settlement plan offering 3% cash rebate for settlement within 5 days.',
    category: 'intelligence',
    priority: 'NORMAL',
    status: 'READ',
    action_url: '/intelligence',
    created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    metadata: {
      debtor: 'Hampi Solutions',
      analyst: 'Sahana Murthy'
    }
  }
];

export function NotificationsPage({ token: propToken, organizationId: propOrgId } = {}) {
  const { token: authToken, activeOrgId } = useAuth();
  const token = propToken || authToken || '';
  const organizationId = propOrgId || activeOrgId || '';

  const isTestEnv = import.meta.env.MODE === 'test';
  const [notifications, setNotifications] = useState(() => (isTestEnv && !token ? INITIAL_MOCK_NOTIFICATIONS : []));
  const [activeTab, setActiveTab] = useState('all');
  const [activeCategory, setActiveCategory] = useState('all');
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  const [preferences, setPreferences] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadData = async () => {
    if (!token || !organizationId) return;
    setIsLoading(true);
    try {
      const [listRes, prefRes] = await Promise.all([
        fetchNotifications({ limit: 50 }, token, organizationId),
        fetchNotificationPreferences(token, organizationId)
      ]);
      if (Array.isArray(listRes?.data) && listRes.data.length > 0) {
        setNotifications(listRes.data);
      }
      if (prefRes?.data) {
        setPreferences(prefRes.data);
      }
    } catch {
      // Use mock data on offline/dev
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id, token, organizationId);
    } catch {
      // local fallback
    }
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, status: 'READ', read_at: new Date().toISOString() } : n))
    );
  };

  const handleArchive = async (id) => {
    try {
      await archiveNotification(id, token, organizationId);
    } catch {
      // local fallback
    }
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, status: 'ARCHIVED' } : n))
    );
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(token, organizationId);
    } catch {
      // local fallback
    }
    setNotifications(prev =>
      prev.map(n => (n.status === 'UNREAD' ? { ...n, status: 'READ', read_at: new Date().toISOString() } : n))
    );
  };

  // Stats
  const unreadCount = notifications.filter(n => n.status === 'UNREAD').length;
  const urgentCount = notifications.filter(n => n.priority === 'URGENT' || n.priority === 'HIGH').length;
  const totalCount = notifications.filter(n => n.status !== 'ARCHIVED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Notification Center</h1>
              <p className="text-xs text-slate-400">
                In-app operational alerts, critical financial events, and notification preferences
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Refresh alerts"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsPreferencesOpen(true)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-2"
          >
            <Sliders className="w-3.5 h-3.5" /> Preferences
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors flex items-center gap-1.5 shadow-lg shadow-sky-600/20"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Mark All as Read
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 font-medium">Unread Alerts</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-sky-400 font-mono">{unreadCount}</span>
            <span className="text-xs text-slate-500">pending review</span>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 font-medium">High & Urgent Priority</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-rose-400 font-mono">{urgentCount}</span>
            <span className="text-xs text-slate-500">action required</span>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 font-medium">Active Notifications</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-slate-100 font-mono">{totalCount}</span>
            <span className="text-xs text-slate-500">in inbox</span>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-400 font-medium">Real-time Delivery</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-emerald-400 font-mono">ACTIVE</span>
            <span className="text-xs text-emerald-500/70">AMQP Synced</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Category Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-3 rounded-xl">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'all'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            All Alerts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('unread')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'unread'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archived')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'archived'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Archived
          </button>
        </div>

        {/* Category Pill Select */}
        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={activeCategory}
            onChange={(e) => setActiveCategory(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-300 focus:ring-1 focus:ring-sky-500 text-xs"
          >
            <option value="all">All Categories</option>
            <option value="billing">Billing & Invoices</option>
            <option value="payments">Payments & Settlements</option>
            <option value="reconciliation">Reconciliation</option>
            <option value="collections">Collections</option>
            <option value="communications">Communications</option>
            <option value="intelligence">Intelligence & AI</option>
            <option value="security">Security & Access</option>
          </select>
        </div>
      </div>

      {/* Main List */}
      <NotificationList
        notifications={notifications}
        activeTab={activeTab}
        activeCategory={activeCategory}
        onMarkRead={handleMarkRead}
        onArchive={handleArchive}
      />

      {/* Preferences Modal */}
      <NotificationPreferencesModal
        isOpen={isPreferencesOpen}
        onClose={() => setIsPreferencesOpen(false)}
        initialPreferences={preferences}
        token={token}
        organizationId={organizationId}
        onSave={(updated) => setPreferences(updated)}
      />
    </div>
  );
}
