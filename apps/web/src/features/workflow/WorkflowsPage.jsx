import React, { useState, useEffect, useCallback } from 'react';
import { GitBranch, RefreshCw, AlertCircle } from 'lucide-react';
import {
  fetchWorkflowSummary,
  fetchWorkflowDefinitions,
  fetchWorkflowInstances,
  fetchWorkflowInstanceById,
  fetchMyWorkflowTasks,
  createWorkflowDefinition,
  startWorkflowInstance,
  cancelWorkflowInstance,
  approveWorkflowTask,
  rejectWorkflowTask,
  requestChangesWorkflowTask,
  escalateOverdueWorkflowTasks
} from '../../services/api.js';
import { WorkflowDashboard } from './WorkflowDashboard.jsx';
import { WorkflowCatalogue } from './WorkflowCatalogue.jsx';
import { WorkflowBuilderModal } from './WorkflowBuilderModal.jsx';
import { MyTasksPanel } from './MyTasksPanel.jsx';
import { ApprovalDetailModal } from './ApprovalDetailModal.jsx';
import { WorkflowInstanceDetail } from './WorkflowInstanceDetail.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function WorkflowsPage({ token: propToken = '', organizationId: propOrgId = '' } = {}) {
  const { token: authToken, activeOrgId } = useAuth();
  const token = propToken || authToken || '';
  const organizationId = propOrgId || activeOrgId || '';
  const [activeTab, setActiveTab] = useState('tasks');
  const [summary, setSummary] = useState({});
  const [definitions, setDefinitions] = useState([]);
  const [instances, setInstances] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [selectedInstance, setSelectedInstance] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [sumRes, defRes, instRes, taskRes] = await Promise.all([
        fetchWorkflowSummary(token, organizationId),
        fetchWorkflowDefinitions({}, token, organizationId),
        fetchWorkflowInstances({}, token, organizationId),
        fetchMyWorkflowTasks(token, organizationId)
      ]);
      setSummary(sumRes?.data || {});
      setDefinitions(defRes?.data || []);
      const instRows = instRes?.data || [];
      setInstances(instRows);
      setMyTasks(taskRes?.data || []);
      if (!selectedInstance && instRows.length > 0) {
        setSelectedInstance(instRows[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load workflow workspace');
    } finally {
      setIsLoading(false);
    }
  }, [token, organizationId, selectedInstance]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateDefinition = async (payload) => {
    setIsSubmitting(true);
    try {
      await createWorkflowDefinition(payload, token, organizationId);
      setIsBuilderOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save workflow definition');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartWorkflow = async (def) => {
    setIsSubmitting(true);
    try {
      const res = await startWorkflowInstance(
        {
          definitionCode: def.code,
          entityType: def.domain || 'entity',
          entityId: `demo-${Date.now()}`,
          contextPayload: { amount: '75000.00' }
        },
        token,
        organizationId
      );
      if (res?.data) {
        setSelectedInstance(res.data);
        setActiveTab('instances');
      }
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to start workflow');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDecision = async (actionFn, taskId, comment) => {
    setIsSubmitting(true);
    setError('');
    try {
      await actionFn(taskId, comment, token, organizationId);
      setSelectedTask(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to process task decision');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectInstance = async (inst) => {
    try {
      const res = await fetchWorkflowInstanceById(inst.id, token, organizationId);
      setSelectedInstance(res?.data || inst);
    } catch {
      setSelectedInstance(inst);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <GitBranch className="w-4 h-4" />
            <span>Module 20 &mdash; Workflow Service</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Approvals, Orchestration &amp; SLA Governance</h1>
          <p className="text-sm text-slate-400 mt-1">
            Dual-control approvals, declarative routing conditions, parallel sign-offs, and SLA escalation.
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

      <WorkflowDashboard
        summary={summary}
        onEscalateOverdue={async () => {
          await escalateOverdueWorkflowTasks(token, organizationId);
          await loadData();
        }}
      />

      <div className="flex gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'tasks', label: `My Tasks (${myTasks.length})` },
          { id: 'instances', label: `Instances (${instances.length})` },
          { id: 'definitions', label: `Definitions (${definitions.length})` }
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

      {activeTab === 'tasks' && (
        <MyTasksPanel tasks={myTasks} onReviewTask={(task) => setSelectedTask(task)} />
      )}

      {activeTab === 'instances' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            {instances.map((inst) => (
              <button
                key={inst.id}
                type="button"
                onClick={() => handleSelectInstance(inst)}
                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                  selectedInstance?.id === inst.id
                    ? 'bg-sky-500/15 border-sky-500/40'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-white">{inst.definitionCode}</span>
                  <span className="text-[11px] font-mono text-sky-400">{inst.status}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {inst.entityType}: {inst.entityId}
                </div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-2">
            <WorkflowInstanceDetail
              instance={selectedInstance}
              onCancelInstance={async (id) => {
                await cancelWorkflowInstance(id, 'Cancelled via UI', token, organizationId);
                await loadData();
              }}
            />
          </div>
        </div>
      )}

      {activeTab === 'definitions' && (
        <WorkflowCatalogue
          definitions={definitions}
          onStartWorkflow={handleStartWorkflow}
          onOpenBuilder={() => setIsBuilderOpen(true)}
        />
      )}

      <WorkflowBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        onSubmit={handleCreateDefinition}
        isSubmitting={isSubmitting}
      />

      <ApprovalDetailModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onApprove={(id, comment) => handleDecision(approveWorkflowTask, id, comment)}
        onReject={(id, comment) => handleDecision(rejectWorkflowTask, id, comment)}
        onRequestChanges={(id, comment) => handleDecision(requestChangesWorkflowTask, id, comment)}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
