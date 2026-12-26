import React, { useState } from 'react';
import { CalendarClock, Trash2, Pause, Play } from 'lucide-react';

export function ScheduledReportsPanel({
  schedules = [],
  reports = [],
  initialReportCode = '',
  onCreateSchedule,
  onToggleSchedule,
  onDeleteSchedule
}) {
  const [name, setName] = useState('');
  const [reportCode, setReportCode] = useState(
    initialReportCode || reports[0]?.code || reports[0]?.report_code || 'ar_summary'
  );
  const [frequency, setFrequency] = useState('daily');
  const [format, setFormat] = useState('xlsx');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateSchedule?.({
      name: name.trim(),
      reportCode,
      frequency,
      format,
      timezone
    });
    setName('');
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs text-slate-300 mb-1" htmlFor="schedule-name">
            Schedule Name
          </label>
          <input
            id="schedule-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Morning AR Ageing Digest"
            className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1" htmlFor="schedule-report">
            Report
          </label>
          <select
            id="schedule-report"
            value={reportCode}
            onChange={(e) => setReportCode(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
          >
            {reports.map((r) => (
              <option key={r.code || r.report_code} value={r.code || r.report_code}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1" htmlFor="schedule-frequency">
            Frequency &amp; Format
          </label>
          <div className="flex gap-1.5">
            <select
              id="schedule-frequency"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="flex-1 px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <select
              aria-label="Schedule format"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
            >
              <option value="xlsx">XLSX</option>
              <option value="csv">CSV</option>
              <option value="pdf">PDF</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
        >
          <CalendarClock className="w-3.5 h-3.5" />
          <span>Create Schedule</span>
        </button>
      </form>

      <div className="space-y-2">
        {schedules.length === 0 ? (
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
            No scheduled reports configured for this organization.
          </div>
        ) : (
          schedules.map((sched) => (
            <div
              key={sched.id}
              className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{sched.name}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border ${
                      sched.isActive
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {sched.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {sched.reportCode} &bull; {sched.frequency} &bull; {sched.format?.toUpperCase()} &bull; {sched.timezone || timezone}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSchedule?.(sched)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                >
                  {sched.isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{sched.isActive ? 'Pause' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSchedule?.(sched.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs text-rose-300 border border-rose-500/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
