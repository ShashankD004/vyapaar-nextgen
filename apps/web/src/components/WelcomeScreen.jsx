import React from 'react';
import { useGatewayHealth } from '../hooks/useGatewayHealth.js';
import { 
  Server, 
  Database, 
  Layers, 
  Cpu, 
  ShieldCheck, 
  Activity, 
  Terminal, 
  ExternalLink 
} from 'lucide-react';

export function WelcomeScreen() {
  const { health, loading } = useGatewayHealth();

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Header section */}
      <div className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Module 0: Project Foundation Active
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-white sm:text-6xl">
          Vyapaar <span className="text-sky-400">NextGEN</span>
        </h1>
        <p className="text-lg text-slate-400 max-w-2xl mx-auto">
          High-performance, event-driven enterprise commerce platform built with a 23-service distributed architecture.
        </p>
      </div>

      {/* Gateway Live Status Banner */}
      <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 mb-10 shadow-lg backdrop-blur">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-lg ${health.status === 'ok' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-200">API Gateway Status:</span>
                <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${health.status === 'ok' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                  {loading ? 'Checking...' : health.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {health.status === 'ok' 
                  ? `Service: ${health.service} (v${health.version}) • Node ${health.nodeVersion} • Uptime: ${health.uptimeSeconds}s`
                  : 'Gateway reachable at http://localhost:4000/health'}
              </p>
            </div>
          </div>
          <a
            href="http://localhost:4000/health"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 bg-sky-950/60 hover:bg-sky-900/60 rounded-lg border border-sky-800/50 transition-colors"
          >
            Inspect Gateway Health <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Foundation Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 hover:border-slate-600 transition-colors">
          <div className="p-3 bg-sky-500/10 text-sky-400 rounded-lg w-fit mb-4">
            <Cpu className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-white text-lg mb-1">Frontend App</h3>
          <p className="text-sm text-slate-400 mb-3">
            Vite 6, React 18, React Router v6, Tailwind CSS. Modular component hierarchy.
          </p>
          <span className="text-xs font-mono text-slate-500">apps/web</span>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 hover:border-slate-600 transition-colors">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg w-fit mb-4">
            <Server className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-white text-lg mb-1">API Gateway</h3>
          <p className="text-sm text-slate-400 mb-3">
            Express ESM, Helmet security, CORS policy, JSON parsing, standardized error handling.
          </p>
          <span className="text-xs font-mono text-slate-500">apps/api/gateway (Port 4000)</span>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 hover:border-slate-600 transition-colors">
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-lg w-fit mb-4">
            <Database className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-white text-lg mb-1">Infrastructure</h3>
          <p className="text-sm text-slate-400 mb-3">
            PostgreSQL 16 (Port 5432), Redis 7 (Port 6379), RabbitMQ 3.13 (AMQP 5672, UI 15672).
          </p>
          <span className="text-xs font-mono text-slate-500">docker-compose.yml</span>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 hover:border-slate-600 transition-colors">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg w-fit mb-4">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-white text-lg mb-1">Shared Contracts</h3>
          <p className="text-sm text-slate-400 mb-3">
            CloudEvents envelopes, AppError hierarchy, structured logging, validation primitives.
          </p>
          <span className="text-xs font-mono text-slate-500">packages/shared</span>
        </div>
      </div>

      {/* Architecture Plan Note */}
      <div className="bg-slate-800/30 border border-slate-700/40 rounded-xl p-6 text-sm text-slate-400">
        <div className="flex items-center gap-2 font-semibold text-slate-300 mb-2">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span>Architectural Scope: Module 0 Verification</span>
        </div>
        <p className="leading-relaxed">
          The foundation layer is fully operational. Business microservices (Auth, Organizations, Customers, Invoicing, Payments, Inventory, etc.) and domain databases will be incrementally scaffolded starting from Module 1 upon approval.
        </p>
      </div>
    </div>
  );
}

