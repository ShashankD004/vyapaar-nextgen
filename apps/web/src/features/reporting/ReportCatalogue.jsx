import React from 'react';
import { Search, Play, CalendarPlus } from 'lucide-react';

const CATEGORY_LABELS = {
  all: 'All',
  financial: 'Financial',
  collections: 'Collections',
  reconciliation: 'Reconciliation',
  customers: 'Customers',
  products: 'Products',
  operational: 'Operational'
};

export function ReportCatalogue({
  reports = [],
  category = 'all',
  searchQuery = '',
  onCategoryChange,
  onSearchChange,
  onRunReport,
  onScheduleReport
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onCategoryChange?.(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                category === key
                  ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search reports..."
            aria-label="Search reports"
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
          No reports match the current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reports.map((report) => (
            <div
              key={report.code}
              className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-sky-400 border border-slate-700">
                    {report.category}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{report.code}</span>
                </div>
                <h4 className="text-sm font-semibold text-white">{report.name}</h4>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{report.description}</p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => onRunReport?.(report)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => onScheduleReport?.(report)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-colors"
                  title="Schedule Report"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Schedule</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
