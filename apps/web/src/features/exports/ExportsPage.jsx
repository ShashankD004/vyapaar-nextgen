import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, AlertCircle, KeyRound, RefreshCw, Plus } from 'lucide-react';
import { ExportDashboard } from './ExportDashboard.jsx';
import { ExportHistory } from './ExportHistory.jsx';
import { CreateExportModal } from './CreateExportModal.jsx';
import { ExportDetailModal } from './ExportDetailModal.jsx';
import {
  fetchExportTemplates,
  fetchExportStats,
  fetchExportJobs,
  cancelExportJob,
  downloadExportFile
} from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function ExportsPage() {
  const { token: authToken, activeOrgId } = useAuth();
  const [manualToken, setManualToken] = useState('');
  const [manualOrgId, setManualOrgId] = useState('');
  const token = authToken || manualToken;
  const organizationId = activeOrgId || manualOrgId;
  const setToken = setManualToken;
  const setOrganizationId = setManualOrgId;
  const [showContextForm, setShowContextForm] = useState(false);

  const [templates, setTemplates] = useState([]);
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    if (!token || !organizationId) return;
    setLoading(true);
    try {
      const [tplRes, statsRes, jobsRes] = await Promise.all([
        fetchExportTemplates(token, organizationId),
        fetchExportStats(token, organizationId),
        fetchExportJobs({ limit: 30 }, token, organizationId)
      ]);
      setTemplates(tplRes.data || []);
      setStats(statsRes.data);
      setJobs(jobsRes.data || []);
    } catch (err) {
      notify('error', err.message || 'Failed to load exports');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId, notify]);

  useEffect(() => {
    if (token && organizationId) loadData();
  }, [token, organizationId, loadData]);

  function handleSaveContext(e) {
    e.preventDefault();
    window.localStorage.setItem('vyapaar_token', token.trim());
    window.localStorage.setItem('vyapaar_org_id', organizationId.trim());
    setShowContextForm(false);
    loadData();
  }

  async function handleDownload(job) {
    try {
      const blob = await downloadExportFile(job.id, token, organizationId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = job.file_name || `${job.export_type}.${job.format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('success', `Downloaded ${job.file_name || job.export_name}`);
    } catch (err) {
      notify('error', err.message || 'Download failed');
    }
  }

  async function handleCancel(job) {
    try {
      await cancelExportJob(job.id, token, organizationId);
      notify('success', 'Export job cancelled');
      loadData();
    } catch (err) {
      notify('error', err.message || 'Failed to cancel export');
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-lg border shadow-lg text-sm ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Business Data Exports</h1>
          <p className="text-sm text-slate-400 mt-1">
            Generate secure CSV, XLSX, PDF, and JSON exports with column-level RBAC and SHA-256 verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowContextForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>Tenant Context</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
          >
            <Plus className="w-4 h-4" />
            <span>New Export</span>
          </button>
        </div>
      </div>

      {showContextForm && (
        <form
          onSubmit={handleSaveContext}
          className="mb-6 p-4 rounded-xl border border-slate-800 bg-slate-900/80 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-xs text-slate-400 mb-1">Bearer Access Token</label>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste JWT access token"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Organization ID (UUID)</label>
            <input
              type="text"
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              placeholder="Organization UUID"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-lg text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400"
          >
            Apply Context
          </button>
        </form>
      )}

      <ExportDashboard stats={stats} />
      <ExportHistory
        jobs={jobs}
        loading={loading}
        onDownload={handleDownload}
        onCancel={handleCancel}
        onInspect={setSelectedJob}
      />

      <CreateExportModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        templates={templates}
        token={token}
        organizationId={organizationId}
        onCreated={() => {
          notify('success', 'Export job queued');
          loadData();
        }}
      />

      <ExportDetailModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}
