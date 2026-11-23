import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  Calendar,
  Clock,
  User,
  FileText,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Activity,
  Plus
} from 'lucide-react';

export function CaseDetailModal({
  isOpen,
  onClose,
  collectionCase,
  onAssignCollector,
  onUpdateStatus,
  onUpdatePriority,
  onCloseCase,
  onLogActivity,
  onOpenPromiseModal,
  onOpenDisputeModal,
  onOpenTaskModal
}) {
  if (!isOpen || !collectionCase) return null;

  const [activeTab, setActiveTab] = useState('overview');
  const [newActivitySubject, setNewActivitySubject] = useState('');
  const [newActivityDesc, setNewActivityDesc] = useState('');
  const [activityType, setActivityType] = useState('phone_call');
  const [collectorName, setCollectorName] = useState('');
  const [collectorId, setCollectorId] = useState('');
  const [newPriority, setNewPriority] = useState(collectionCase.priority);
  const [priorityReason, setPriorityReason] = useState('');
  const [closeReason, setCloseReason] = useState('');

  const priorityColors = {
    critical: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
    medium: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    low: 'bg-slate-500/10 text-slate-400 border-slate-500/30'
  };

  const statusColors = {
    open: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    assigned: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    in_progress: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
    awaiting_customer: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    promise_received: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    disputed: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    escalated: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    resolved: 'bg-teal-500/10 text-teal-400 border-teal-500/30',
    closed: 'bg-slate-700 text-slate-300 border-slate-600'
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!newActivitySubject || !newActivityDesc) return;
    await onLogActivity({
      subject: newActivitySubject,
      description: newActivityDesc,
      activityType,
      channel: 'phone'
    });
    setNewActivitySubject('');
    setNewActivityDesc('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <ShieldAlert className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">{collectionCase.case_reference}</h3>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-md border ${
                    statusColors[collectionCase.case_status] || 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {collectionCase.case_status.replace('_', ' ')}
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-md border ${
                    priorityColors[collectionCase.priority] || 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {collectionCase.priority} Priority
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Outstanding: ₹{collectionCase.outstanding_amount_snapshot} {collectionCase.currency} &bull; Opened on{' '}
                {new Date(collectionCase.opened_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbars */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2.5 bg-slate-800/40 border-b border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenPromiseModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg font-medium transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Record Promise</span>
            </button>
            <button
              onClick={onOpenDisputeModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg font-medium transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Raise Dispute</span>
            </button>
            <button
              onClick={onOpenTaskModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 rounded-lg font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!['resolved', 'closed'].includes(collectionCase.case_status) && (
              <button
                onClick={() => {
                  const reason = prompt('Please enter case closure reason:');
                  if (reason) onCloseCase(reason);
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg font-medium transition-colors"
              >
                Close Case
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 px-6 bg-slate-900 text-xs font-medium">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-sky-500 text-sky-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Overview & Scoring
          </button>
          <button
            onClick={() => setActiveTab('activities')}
            className={`py-3 px-4 border-b-2 transition-colors ${
              activeTab === 'activities'
                ? 'border-sky-500 text-sky-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Activity Timeline ({collectionCase.activities?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('promises')}
            className={`py-3 px-4 border-b-2 transition-colors ${
              activeTab === 'promises'
                ? 'border-sky-500 text-sky-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Promises-to-Pay ({collectionCase.promises?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`py-3 px-4 border-b-2 transition-colors ${
              activeTab === 'tasks'
                ? 'border-sky-500 text-sky-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Tasks ({collectionCase.tasks?.length || 0})
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Prioritization Scoring Box */}
              <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-700/60">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Prioritization Engine Assessment</h4>
                    <p className="text-xs text-slate-400">Explainable deterministic recovery urgency scoring</p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-sky-400">{collectionCase.priority_score || 50}</span>
                    <span className="text-xs text-slate-500"> / 100 pts</span>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="text-xs text-slate-300 italic mb-4">
                    "{collectionCase.priority_factors?.find?.(f => f.explanation) ? 'Priority factors applied based on days overdue and credit risk' : 'Standard recovery prioritization algorithm applied.'}"
                  </p>

                  <div className="space-y-2">
                    {(collectionCase.priority_factors || []).map((f, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-1 px-2.5 rounded bg-slate-900/50">
                        <span className="text-slate-300 capitalize">{f.explanation || f.name.replace('_', ' ')}</span>
                        <span className="font-semibold text-sky-400">+{f.points} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Collector Assignment Card */}
              <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-5">
                <h4 className="text-sm font-semibold text-white mb-2">Assigned Collector</h4>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="p-2 bg-slate-700 text-slate-300 rounded-lg">
                      <User className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-sm font-medium text-white">
                        {collectionCase.assigned_collector_name || 'Unassigned'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {collectionCase.assigned_collector_id ? `ID: ${collectionCase.assigned_collector_id.slice(0, 8)}` : 'No recovery agent assigned yet'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const name = prompt('Enter collector name to assign:');
                      const id = prompt('Enter collector user ID:');
                      if (name && id) onAssignCollector({ collectorName: name, collectorId: id });
                    }}
                    className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-medium transition-colors"
                  >
                    {collectionCase.assigned_collector_id ? 'Reassign' : 'Assign Collector'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'activities' && (
            <div className="space-y-6">
              {/* Log Activity Form */}
              <form onSubmit={handleAddActivity} className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Log Customer Interaction</h4>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newActivitySubject}
                    onChange={(e) => setNewActivitySubject(e.target.value)}
                    required
                    placeholder="Subject (e.g., CFO phone conversation)..."
                    className="col-span-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                  >
                    <option value="phone_call">Phone Call</option>
                    <option value="email_follow_up">Email Follow-up</option>
                    <option value="meeting">In-Person Meeting</option>
                    <option value="internal_note">Internal Note</option>
                  </select>
                </div>
                <textarea
                  value={newActivityDesc}
                  onChange={(e) => setNewActivityDesc(e.target.value)}
                  required
                  rows={2}
                  placeholder="Record call outcome, discussion points, or debtor response..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  Post Activity Note
                </button>
              </form>

              {/* Activity Timeline List */}
              <div className="space-y-3">
                {(collectionCase.activities || []).map((act) => (
                  <div key={act.id} className="p-3 bg-slate-800/30 border border-slate-700/40 rounded-lg text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="font-semibold text-white capitalize">{act.subject}</span>
                      <span>{new Date(act.activity_at || act.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-300">{act.description}</p>
                    <div className="text-[11px] text-slate-500 pt-1">
                      Logged by {act.performed_by_name || 'Agent'} &bull; Channel: {act.channel}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'promises' && (
            <div className="space-y-3">
              {(collectionCase.promises || []).map((p) => (
                <div key={p.id} className="p-4 bg-slate-800/30 border border-slate-700/40 rounded-xl text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm text-white">₹{p.promised_amount} {p.currency}</div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-800 text-slate-300">
                      {p.promise_status}
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Promised Date: <span className="text-slate-200">{p.promised_payment_date}</span> &bull; Fulfilled so far: ₹{p.fulfilled_amount || '0.00'}
                  </div>
                  {p.notes && <p className="text-slate-300 italic">"{p.notes}"</p>}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-3">
              {(collectionCase.tasks || []).map((t) => (
                <div key={t.id} className="p-4 bg-slate-800/30 border border-slate-700/40 rounded-xl text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-white">{t.task_title}</div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-slate-800 text-slate-300">
                      {t.task_status}
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Due: {new Date(t.due_at).toLocaleString()} &bull; Assigned to: {t.assigned_to_name || 'Unassigned'}
                  </div>
                  {t.description && <p className="text-slate-300">{t.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
