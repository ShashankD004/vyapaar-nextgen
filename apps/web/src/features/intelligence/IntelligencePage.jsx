import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  MessageSquare,
  ShieldAlert,
  TrendingUp,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { IntelligenceDashboard } from './IntelligenceDashboard.jsx';
import { CashRecoveryCopilot } from './CashRecoveryCopilot.jsx';
import { InvoiceRiskTable } from './InvoiceRiskTable.jsx';
import { CashRecoveryForecastView } from './CashRecoveryForecastView.jsx';
import { WhatIfSimulator } from './WhatIfSimulator.jsx';
import { RecommendationsView } from './RecommendationsView.jsx';
import {
  fetchIntelligenceDashboard,
  fetchRiskAssessments,
  fetchRecoveryForecast,
  simulateRecoveryScenario,
  fetchRecommendations,
  actOnRecommendation,
  askCopilot
} from '../../services/api.js';

import { useAuth } from '../../context/AuthContext.jsx';

export function IntelligencePage() {
  const { token: authToken, activeOrgId } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = authToken || '';
  const organizationId = activeOrgId || '';

  const loadData = async () => {
    if (!token || !organizationId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const [dashRes, riskRes, foreRes, recRes] = await Promise.all([
        fetchIntelligenceDashboard(token, organizationId).catch(() => ({ data: null })),
        fetchRiskAssessments({}, token, organizationId).catch(() => ({ data: [] })),
        fetchRecoveryForecast({ period: 'weekly' }, token, organizationId).catch(() => ({ data: null })),
        fetchRecommendations({ status: 'pending' }, token, organizationId).catch(() => ({ data: [] }))
      ]);

      setDashboardData(dashRes?.data || null);
      setAssessments(riskRes?.data || []);
      setForecast(foreRes?.data || null);
      setRecommendations(recRes?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load intelligence data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleActRecommendation = async (id, action) => {
    await actOnRecommendation(id, action, token, organizationId);
    await loadData();
  };

  const handleInquireCopilot = async (message, conversationId) => {
    return askCopilot(message, conversationId, token, organizationId);
  };

  const handleSimulate = async (scenario) => {
    return simulateRecoveryScenario(scenario, token, organizationId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Cash Recovery Copilot & Intelligence</h1>
            <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono">
              Module 12
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-1">
            Explainable invoice delinquency risk scoring, cash recovery forecasting, what-if simulator, and conversational AI grounded in authorized ledger data.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:text-white border border-slate-700 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs font-medium">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'dashboard'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab('copilot')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'copilot'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Cash Recovery Copilot</span>
        </button>
        <button
          onClick={() => setActiveTab('risk')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'risk'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Risk Assessments ({assessments.length})
        </button>
        <button
          onClick={() => setActiveTab('forecast')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'forecast'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Recovery Forecast
        </button>
        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'simulator'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          What-If Simulator
        </button>
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'recommendations'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Action Recommendations ({recommendations.length})
        </button>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'dashboard' && (
        <IntelligenceDashboard
          dashboardData={dashboardData}
          onOpenCopilot={() => setActiveTab('copilot')}
          onOpenSimulator={() => setActiveTab('simulator')}
        />
      )}

      {activeTab === 'copilot' && (
        <CashRecoveryCopilot onInquire={handleInquireCopilot} />
      )}

      {activeTab === 'risk' && (
        <InvoiceRiskTable assessments={assessments} />
      )}

      {activeTab === 'forecast' && (
        <CashRecoveryForecastView forecast={forecast} />
      )}

      {activeTab === 'simulator' && (
        <WhatIfSimulator onSimulate={handleSimulate} />
      )}

      {activeTab === 'recommendations' && (
        <RecommendationsView
          recommendations={recommendations}
          onAction={handleActRecommendation}
        />
      )}
    </div>
  );
}
