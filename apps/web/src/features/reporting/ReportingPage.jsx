import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, RefreshCw, AlertCircle } from 'lucide-react';
import {
  fetchReportCatalogue,
  fetchReportExecutions,
  fetchReportSchedules,
  runReport,
  downloadReportFile,
  createReportSchedule,
  updateReportSchedule,
  deleteReportSchedule
} from '../../services/api.js';
import { ReportingDashboard } from './ReportingDashboard.jsx';
import { ReportCatalogue } from './ReportCatalogue.jsx';
import { ReportBuilderModal } from './ReportBuilderModal.jsx';
import { ReportResultView } from './ReportResultView.jsx';
import { ScheduledReportsPanel } from './ScheduledReportsPanel.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function ReportingPage({ token: propToken = '', organizationId: propOrgId = '' } = {}) {
  const { token: authToken, activeOrgId } = useAuth();
  const token = propToken || authToken || '';
  const organizationId = propOrgId || activeOrgId || '';
  const [activeTab, setActiveTab] = useState('catalogue');
  const [catalogue, setCatalogue] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [activeExecution, setActiveExecution] = useState(null);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [catRes, execRes, schedRes] = await Promise.all([
        fetchReportCatalogue(
          {
            category: category === 'all' ? undefined : category,
            q: searchQuery || undefined
          },
          token,
          organizationId
        ),
        fetchReportExecutions({}, token, organizationId),
        fetchReportSchedules(token, organizationId)
      ]);
      setCatalogue(catRes?.data || []);
      const execRows = execRes?.data || [];
      setExecutions(execRows);
      setSchedules(schedRes?.data || []);
      if (!activeExecution && execRows.length > 0) {
        setActiveExecution(execRows[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load reporting workspace');
    } finally {
      setIsLoading(false);
    }
  }, [category, searchQuery, token, organizationId, activeExecution]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenBuilder = (report) => {
    setSelectedReport(report);
    setIsBuilderOpen(true);
  };

  const handleRunReport = async (reportCode, payload) => {
    setIsRunning(true);
    setError('');
    try {
      const res = await runReport(reportCode, payload, token, organizationId);
      const execution = res?.data;
      if (execution) {
        setActiveExecution(execution);
        setExecutions((prev) => [execution, ...prev.filter((item) => item.id !== execution.id)]);
        setActiveTab('history');
      }
      setIsBuilderOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to execute report');
    } finally {
      setIsRunning(false);
    }
  };

  const handleDownload = async (execution) => {
    try {
      const blob = await downloadReportFile(execution.id, token, organizationId);
      if (typeof URL !== 'undefined' && URL.createObjectURL) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${execution.reportCode}.${execution.format}`;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setError(err.message || 'Failed to download report');
    }
  };

  const handleCreateSchedule = async (payload) => {
    try {
      const res = await createReportSchedule(payload, token, organizationId);
      if (res?.data) {
        setSchedules((prev) => [res.data, ...prev]);
      }
    } catch (err) {
      setError(err.message || 'Failed to create report schedule');
    }
  };

  const handleToggleSchedule = async (schedule) => {
    try {
      const res = await updateReportSchedule(
        schedule.id,
        { isActive: !schedule.isActive },
        token,
        organizationId
      );
      if (res?.data) {
        setSchedules((prev) => prev.map((s) => (s.id === schedule.id ? res.data : s)));
      }
    } catch (err) {
      setError(err.message || 'Failed to update schedule');
    }
  };

  const handleDeleteSchedule = async (id) => {
    try {
      await deleteReportSchedule(id, token, organizationId);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete schedule');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" />
            <span>Module 19 &mdash; Reporting Service</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Enterprise Financial &amp; Operational Reports</h1>
          <p className="text-sm text-slate-400 mt-1">
            Live receivables ageing, payment reconciliation, collections recovery, and scheduled report digests.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <ReportingDashboard
        catalogue={catalogue}
        executions={executions}
        schedules={schedules}
        onQuickRun={handleOpenBuilder}
      />

      <div className="flex gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'catalogue', label: 'Report Catalogue' },
          { id: 'history', label: `Execution History (${executions.length})` },
          { id: 'schedules', label: `Schedules (${schedules.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'catalogue' && (
        <ReportCatalogue
          reports={catalogue}
          category={category}
          searchQuery={searchQuery}
          onCategoryChange={setCategory}
          onSearchChange={setSearchQuery}
          onRunReport={handleOpenBuilder}
          onScheduleReport={(report) => {
            setSelectedReport(report);
            setActiveTab('schedules');
          }}
        />
      )}

      {activeTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Executions</h3>
            {executions.length === 0 ? (
              <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
                No report executions yet.
              </div>
            ) : (
              executions.map((exec) => (
                <button
                  key={exec.id}
                  type="button"
                  onClick={() => setActiveExecution(exec)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    activeExecution?.id === exec.id
                      ? 'bg-sky-500/15 border-sky-500/40'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">{exec.reportCode}</span>
                    <span className="text-[11px] font-mono text-sky-400">{exec.format?.toUpperCase()}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Status: {exec.status} &bull; Rows: {exec.rowCount ?? 0}
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="lg:col-span-2">
            <ReportResultView execution={activeExecution} onDownload={handleDownload} />
          </div>
        </div>
      )}

      {activeTab === 'schedules' && (
        <ScheduledReportsPanel
          schedules={schedules}
          reports={catalogue}
          initialReportCode={selectedReport?.code}
          onCreateSchedule={handleCreateSchedule}
          onToggleSchedule={handleToggleSchedule}
          onDeleteSchedule={handleDeleteSchedule}
        />
      )}

      <ReportBuilderModal
        report={selectedReport}
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        onSubmit={handleRunReport}
        isSubmitting={isRunning}
      />
    </div>
  );
}
