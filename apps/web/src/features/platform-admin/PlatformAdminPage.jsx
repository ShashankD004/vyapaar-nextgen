import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Building2, Flag, Settings, Activity, LifeBuoy, KeyRound, Lock, RefreshCw, AlertCircle } from 'lucide-react';
import {
  fetchPlatformOverview,
  fetchPlatformOrganizations,
  suspendPlatformOrganization,
  reactivatePlatformOrganization,
  fetchPlatformFeatureFlags,
  upsertPlatformFeatureFlag,
  fetchPlatformConfigurations,
  fetchPlatformOperationsHealth,
  fetchPlatformSupportCases,
  fetchPlatformBreakGlassRequests,
  approvePlatformBreakGlass,
  fetchPlatformSecurityIncidents
} from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function PlatformAdminPage({ token: propToken = '', platformRoles: propRoles = [], initialTab = 'dashboard' } = {}) {
  const { token: authToken, user } = useAuth();
  const token = propToken || authToken || '';
  const platformRoles = propRoles?.length ? propRoles : user?.platformRoles || [];
  const [activeTab, setActiveTab] = useState(initialTab);
  const [overview, setOverview] = useState({});
  const [organizations, setOrganizations] = useState([]);
  const [flags, setFlags] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [servicesHealth, setServicesHealth] = useState([]);
  const [supportCases, setSupportCases] = useState([]);
  const [breakGlassRequests, setBreakGlassRequests] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [actionModal, setActionModal] = useState(null); // { org, type: 'suspend' | 'reactivate' }
  const [reasonInput, setReasonInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Strict frontend route guard complement (backend always enforces independently)
  const hasPlatformRole = Array.isArray(platformRoles) && platformRoles.length > 0;

  const loadData = useCallback(async () => {
    if (!hasPlatformRole) return;
    setIsLoading(true);
    setError('');
    try {
      const [ov, orgs, fl, cfg, ops, sup, bg, sec] = await Promise.all([
        fetchPlatformOverview(token).catch(() => ({ data: {} })),
        fetchPlatformOrganizations('', token).catch(() => ({ data: [] })),
        fetchPlatformFeatureFlags(token).catch(() => ({ data: [] })),
        fetchPlatformConfigurations(token).catch(() => ({ data: [] })),
        fetchPlatformOperationsHealth(token).catch(() => ({ data: [] })),
        fetchPlatformSupportCases(token).catch(() => ({ data: [] })),
        fetchPlatformBreakGlassRequests(token).catch(() => ({ data: [] })),
        fetchPlatformSecurityIncidents(token).catch(() => ({ data: [] }))
      ]);
      setOverview(ov?.data || {});
      setOrganizations(orgs?.data || []);
      setFlags(fl?.data || []);
      setConfigs(cfg?.data || []);
      setServicesHealth(ops?.data || []);
      setSupportCases(sup?.data || []);
      setBreakGlassRequests(bg?.data || []);
      setIncidents(sec?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load platform administration data');
    } finally {
      setIsLoading(false);
    }
  }, [hasPlatformRole, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!hasPlatformRole) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <Lock className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Platform Administrator Access Required</h2>
        <p className="text-sm text-slate-400">
          Ordinary tenant roles (including Organization Owners) cannot access Vyapaar NextGEN platform governance.
        </p>
      </div>
    );
  }

  const handleConfirmOrgAction = async (e) => {
    e.preventDefault();
    if (!actionModal || reasonInput.trim().length < 5) {
      setError('A mandatory reason (minimum 5 characters) is required');
      return;
    }
    setError('');
    try {
      if (actionModal.type === 'suspend') {
        await suspendPlatformOrganization(actionModal.org.id, reasonInput.trim(), token);
      } else {
        await reactivatePlatformOrganization(actionModal.org.id, reasonInput.trim(), token);
      }
      setActionModal(null);
      setReasonInput('');
      await loadData();
    } catch (err) {
      setError(err.message || 'Organization governance action failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            <span>Module 23 &mdash; Platform Admin Service</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Platform Governance, Operations &amp; Security</h1>
          <p className="text-sm text-slate-400 mt-1">
            Scoped SaaS administration without bypassing tenant financial boundaries.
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Organizations</div>
          <div className="text-2xl font-bold text-white mt-1">{organizations.length}</div>
        </div>
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Feature Flags</div>
          <div className="text-2xl font-bold text-white mt-1">{overview.featureFlagsCount ?? flags.length}</div>
        </div>
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Support Cases</div>
          <div className="text-2xl font-bold text-white mt-1">{overview.supportCasesCount ?? supportCases.length}</div>
        </div>
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Security Signals</div>
          <div className="text-2xl font-bold text-white mt-1">{overview.securityIncidentsCount ?? incidents.length}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'dashboard', label: 'Organizations', icon: Building2 },
          { id: 'flags', label: 'Feature Flags', icon: Flag },
          { id: 'config', label: 'Configuration', icon: Settings },
          { id: 'operations', label: 'Operations Health', icon: Activity },
          { id: 'support', label: 'Support Cases', icon: LifeBuoy },
          { id: 'break-glass', label: 'Break-Glass', icon: KeyRound }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                activeTab === tab.id
                  ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'dashboard' && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Governance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-200">
              {organizations.map((org) => (
                <tr key={org.id}>
                  <td className="px-4 py-3 font-semibold text-white">{org.name}</td>
                  <td className="px-4 py-3 font-mono">{org.status}</td>
                  <td className="px-4 py-3 text-right">
                    {org.status === 'SUSPENDED' ? (
                      <button
                        type="button"
                        onClick={() => setActionModal({ org, type: 'reactivate' })}
                        className="px-3 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      >
                        Reactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActionModal({ org, type: 'suspend' })}
                        className="px-3 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'flags' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {flags.map((flag) => (
            <div key={flag.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
              <div>
                <div className="text-sm font-semibold text-white">{flag.name}</div>
                <div className="text-xs font-mono text-slate-400">
                  {flag.flagKey} &bull; v{flag.version} &bull; Rollout: {flag.rolloutPercent}%
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await upsertPlatformFeatureFlag(
                    { flagKey: flag.flagKey, name: flag.name, isEnabled: !flag.isEnabled, rolloutPercent: flag.rolloutPercent },
                    token
                  );
                  await loadData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  flag.isEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {flag.isEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'config' && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
          {configs.map((cfg) => (
            <div key={cfg.configKey} className="flex justify-between py-2 border-b border-slate-800/70">
              <span className="font-mono text-white">{cfg.configKey}</span>
              <span className="font-mono text-slate-400">{cfg.isSecret ? '********' : JSON.stringify(cfg.value)}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'operations' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {servicesHealth.map((s) => (
            <div key={s.name} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
              <span className="text-xs font-semibold text-white">{s.name}</span>
              <span className="text-xs font-mono text-sky-400">{s.status}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'support' && (
        <div className="space-y-2">
          {supportCases.map((c) => (
            <div key={c.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex justify-between text-xs">
              <div>
                <div className="font-semibold text-white">{c.subject}</div>
                <div className="text-slate-400">{c.caseNumber} &bull; {c.category}</div>
              </div>
              <span className="font-mono text-amber-400">{c.status}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'break-glass' && (
        <div className="space-y-2">
          {breakGlassRequests.map((r) => (
            <div key={r.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-semibold text-white">{r.scope}</div>
                <div className="text-slate-400">{r.reason}</div>
              </div>
              {r.status === 'PENDING' ? (
                <button
                  type="button"
                  onClick={async () => {
                    await approvePlatformBreakGlass(r.id, token);
                    await loadData();
                  }}
                  className="px-3 py-1 rounded bg-emerald-500 text-slate-950 font-semibold"
                >
                  Approve
                </button>
              ) : (
                <span className="font-mono text-sky-400">{r.status}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {actionModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmOrgAction}
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              Confirm {actionModal.type === 'suspend' ? 'Suspension' : 'Reactivation'}: {actionModal.org.name}
            </h3>
            <textarea
              rows={3}
              value={reasonInput}
              onChange={(e) => setReasonInput(e.target.value)}
              placeholder="Mandatory administrative reason (min 5 chars)..."
              aria-label="Mandatory administrative reason"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs"
              >
                Confirm Action
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
