import React from 'react';
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Mail,
  MessageSquare,
  Smartphone,
  TrendingUp,
  Percent
} from 'lucide-react';

export function CommunicationsDashboard({ dashboardData }) {
  const kpis = dashboardData?.kpis || {
    totalRequests: 0,
    deliveredCount: 0,
    failedCount: 0,
    pendingCount: 0,
    deliveryRatePercent: 100
  };

  const channelBreakdown = dashboardData?.channelBreakdown || [
    { channel: 'email', count: 0, label: 'Email Notifications' },
    { channel: 'sms', count: 0, label: 'SMS Alerts (TRAI Compliant)' },
    { channel: 'whatsapp', count: 0, label: 'WhatsApp Business' }
  ];

  const recentActivities = dashboardData?.recentActivities || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Dispatched</span>
            <div className="p-2 bg-sky-500/10 rounded-lg text-sky-400">
              <Send className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{kpis.totalRequests}</span>
            <span className="text-xs text-slate-400">messages</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Successfully Delivered</span>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">{kpis.deliveredCount}</span>
            <span className="text-xs text-slate-400">verified</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Delivery Rate</span>
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-indigo-400">{kpis.deliveryRatePercent}%</span>
            <span className="text-xs text-slate-400">success</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Delivery Failures</span>
            <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-400">{kpis.failedCount}</span>
            <span className="text-xs text-slate-400">undelivered</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">In Transit / Queued</span>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400">{kpis.pendingCount}</span>
            <span className="text-xs text-slate-400">active</span>
          </div>
        </div>
      </div>

      {/* Channel Volume Breakdown & Compliance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            Multi-Channel Traffic Distribution
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {channelBreakdown.map((item) => (
              <div key={item.channel} className="bg-slate-800/50 border border-slate-700/60 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
                    {item.channel === 'email' && <Mail className="w-5 h-5" />}
                    {item.channel === 'sms' && <Smartphone className="w-5 h-5" />}
                    {item.channel === 'whatsapp' && <MessageSquare className="w-5 h-5 text-emerald-400" />}
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">{item.channel}</span>
                    <h4 className="text-lg font-bold text-white">{item.count}</h4>
                  </div>
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            Indian Telecom & TRAI Compliance
          </h3>
          <div className="space-y-3 text-xs text-slate-300">
            <div className="p-3 bg-slate-800/40 rounded-lg border border-slate-700/50">
              <span className="font-semibold text-sky-400">Quiet Hours Protection</span>
              <p className="mt-1 text-slate-400">Commercial SMS & promotional WhatsApp calls restricted between 21:00 and 08:00 IST (Asia/Kolkata).</p>
            </div>
            <div className="p-3 bg-slate-800/40 rounded-lg border border-slate-700/50">
              <span className="font-semibold text-emerald-400">Multilingual Localization</span>
              <p className="mt-1 text-slate-400">Native template rendering in English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी) with INR symbol formatting.</p>
            </div>
            <div className="p-3 bg-slate-800/40 rounded-lg border border-slate-700/50">
              <span className="font-semibold text-indigo-400">Explicit Opt-In / DND</span>
              <p className="mt-1 text-slate-400">Automated pre-flight consent verification preventing dispatch to opted-out recipients.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Dispatches Activity Stream */}
      {recentActivities.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Recent Communication Activities</h3>
          <div className="divide-y divide-slate-800">
            {recentActivities.map((act) => (
              <div key={act.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sky-400">{act.activity_type}</span>
                  <span className="text-slate-300">{act.description}</span>
                </div>
                <span className="text-slate-500 font-mono">
                  {act.created_at ? new Date(act.created_at).toLocaleTimeString('en-IN') : 'Just now'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
