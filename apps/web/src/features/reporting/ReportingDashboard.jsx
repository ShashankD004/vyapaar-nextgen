import React from 'react';
import { BarChart3, Clock, CheckCircle2, CalendarClock } from 'lucide-react';

export function ReportingDashboard({ catalogue = [], executions = [], schedules = [], onQuickRun }) {
  const completedCount = executions.filter((e) => e.status === 'completed').length;
  const activeSchedulesCount = schedules.filter((s) => s.isActive ?? s.is_enabled).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>System Reports</span>
            <BarChart3 className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white">{catalogue.length}</div>
          <div className="text-xs text-slate-500 mt-1">Across 6 operational domains</div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Total Executions</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">{executions.length}</div>
          <div className="text-xs text-slate-500 mt-1">Auditable tenant runs</div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Completed Runs</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">{completedCount}</div>
          <div className="text-xs text-slate-500 mt-1">Ready for CSV / XLSX / PDF</div>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Active Schedules</span>
            <CalendarClock className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{activeSchedulesCount}</div>
          <div className="text-xs text-slate-500 mt-1">Asia/Kolkata &amp; tenant tz</div>
        </div>
      </div>

      {catalogue.length > 0 && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Quick Launch Key Financial Reports</h3>
          <div className="flex flex-wrap gap-2">
            {catalogue.slice(0, 5).map((report) => (
              <button
                key={report.code || report.report_code}
                type="button"
                onClick={() => onQuickRun?.(report)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-500/40 text-xs text-slate-200 transition-colors"
              >
                {report.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
