import React, { useState } from 'react';
import { Search, Filter, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, Eye, Hash } from 'lucide-react';

export function AuditLogTable({ events = [], onSelectEvent, loading }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedOutcome, setSelectedOutcome] = useState('ALL');

  const filteredEvents = events.filter((e) => {
    const matchesSearch =
      searchTerm === '' ||
      e.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.resource_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.resource_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.actor_display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.reason?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'ALL' || e.category === selectedCategory;
    const matchesOutcome = selectedOutcome === 'ALL' || e.outcome === selectedOutcome;

    return matchesSearch && matchesCategory && matchesOutcome;
  });

  const getOutcomeBadge = (outcome) => {
    switch (outcome) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            SUCCESS
          </span>
        );
      case 'DENIED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" />
            DENIED
          </span>
        );
      case 'FAILURE':
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" />
            FAILURE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-700 text-slate-300">
            {outcome}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by action, actor, resource, or reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Category:</span>
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-xs text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Categories</option>
            <option value="billing">Billing</option>
            <option value="payments">Payments</option>
            <option value="reconciliation">Reconciliation</option>
            <option value="collections">Collections</option>
            <option value="communications">Communications</option>
            <option value="intelligence">Intelligence</option>
            <option value="security">Security</option>
            <option value="customers">Customers</option>
            <option value="products">Products</option>
          </select>

          <select
            value={selectedOutcome}
            onChange={(e) => setSelectedOutcome(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-xs text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Outcomes</option>
            <option value="SUCCESS">Success</option>
            <option value="DENIED">Denied</option>
            <option value="FAILURE">Failure</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Seq</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">SHA-256 Hash</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Loading audit trail records...
                  </td>
                </tr>
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No audit events match the specified filters.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-sky-400 font-semibold">
                      #{event.sequence_number}
                    </td>
                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                      {new Date(event.occurred_at).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{event.actor_display_name || event.actor_id}</div>
                      <div className="text-[10px] text-slate-500 capitalize">{event.actor_type}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs text-sky-300">{event.action}</span>
                      <span className="block text-[10px] text-slate-500 capitalize">{event.category}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-300">
                      {event.resource_type}
                      {event.resource_id && (
                        <span className="text-slate-500 block text-[10px] truncate max-w-[120px]">
                          {event.resource_id}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{getOutcomeBadge(event.outcome)}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                        {event.integrity_hash?.slice(0, 8)}...{event.integrity_hash?.slice(-6)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onSelectEvent(event)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
