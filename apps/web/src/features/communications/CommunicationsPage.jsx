import React, { useState, useEffect } from 'react';
import {
  Send,
  MessageSquare,
  FileText,
  ShieldCheck,
  RefreshCw,
  Search,
  Filter,
  Plus
} from 'lucide-react';
import { CommunicationsDashboard } from './CommunicationsDashboard.jsx';
import { MessageHistoryTable } from './MessageHistoryTable.jsx';
import { SendMessageModal } from './SendMessageModal.jsx';
import { TemplateManagementModal } from './TemplateManagementModal.jsx';
import { CustomerPreferencesModal } from './CustomerPreferencesModal.jsx';
import {
  fetchCommunicationsDashboard,
  fetchCommunicationMessages,
  fetchCommunicationTemplates,
  sendCommunicationMessage,
  cancelCommunicationMessage,
  createCommunicationTemplate,
  updateCustomerPreferences
} from '../../services/api.js';

export function CommunicationsPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false);

  // Authentication Context (localStorage or mock for dev)
  const token = localStorage.getItem('token') || '';
  const organizationId = localStorage.getItem('organizationId') || '11111111-1111-4111-8111-111111111111';

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [dashRes, msgRes, tplRes] = await Promise.all([
        fetchCommunicationsDashboard(token, organizationId).catch(() => ({ data: null })),
        fetchCommunicationMessages({ search, channel: channelFilter, status: statusFilter }, token, organizationId).catch(() => ({ data: [] })),
        fetchCommunicationTemplates({}, token, organizationId).catch(() => ({ data: [] }))
      ]);

      setDashboardData(dashRes?.data || null);
      setMessages(msgRes?.data || []);
      setTemplates(tplRes?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load communications data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [channelFilter, statusFilter]);

  const handleSendMessage = async (payload) => {
    await sendCommunicationMessage(payload, token, organizationId);
    await loadData();
  };

  const handleCancelMessage = async (id) => {
    if (confirm('Cancel this pending communication request?')) {
      await cancelCommunicationMessage(id, 'User cancelled from UI', token, organizationId);
      await loadData();
    }
  };

  const handleCreateTemplate = async (payload) => {
    await createCommunicationTemplate(payload, token, organizationId);
    await loadData();
  };

  const handleUpdatePreferences = async (payload) => {
    await updateCustomerPreferences(payload, token, organizationId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Communications & Notifications</h1>
            <span className="text-xs bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded font-mono">
              Module 11
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-1">
            Enterprise multi-channel dispatch (Email, SMS, WhatsApp), TRAI quiet-hours compliance, and multilingual Kannada/English/Hindi messaging.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsTemplateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
          >
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>Templates</span>
          </button>

          <button
            onClick={() => setIsPreferencesModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>Consent & Opt-in</span>
          </button>

          <button
            onClick={() => setIsSendModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Send Notification</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'messages'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Dispatched Messages ({messages.length})
          </button>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
          title="Refresh data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'dashboard' && (
        <CommunicationsDashboard dashboardData={dashboardData} />
      )}

      {activeTab === 'messages' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search by reference, recipient name or target..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500"
              />
            </div>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300"
            >
              <option value="">All Channels</option>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300"
            >
              <option value="">All Statuses</option>
              <option value="delivered">Delivered</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="queued">Queued</option>
            </select>
          </div>

          <MessageHistoryTable
            messages={messages}
            onCancelMessage={handleCancelMessage}
          />
        </div>
      )}

      {/* Modals */}
      <SendMessageModal
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
        onSend={handleSendMessage}
        templates={templates}
      />

      <TemplateManagementModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        templates={templates}
        onCreateTemplate={handleCreateTemplate}
      />

      <CustomerPreferencesModal
        isOpen={isPreferencesModalOpen}
        onClose={() => setIsPreferencesModalOpen(false)}
        onUpdatePreference={handleUpdatePreferences}
      />
    </div>
  );
}
