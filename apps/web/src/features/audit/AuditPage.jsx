import React, { useState, useEffect } from 'react';
import { Shield, RefreshCw } from 'lucide-react';
import { AuditDashboard } from './AuditDashboard.jsx';
import { AuditLogTable } from './AuditLogTable.jsx';
import { AuditDetailModal } from './AuditDetailModal.jsx';
import { IntegrityVerificationModal } from './IntegrityVerificationModal.jsx';
import { AuditExportModal } from './AuditExportModal.jsx';
import { fetchAuditDashboard, fetchAuditEvents } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

// Fictional Karnataka & Indian Demonstration Sample Data
const MOCK_EVENTS = [
  {
    id: 'f101-cauvery-001',
    sequence_number: 48,
    organization_id: 'org-karnataka-001',
    actor_id: 'usr-kavya-101',
    actor_type: 'user',
    actor_display_name: 'Kavya Hegde',
    action: 'invoice.issued.v1',
    category: 'billing',
    resource_type: 'invoice',
    resource_id: 'INV-2026-0089',
    service_name: 'invoices-service',
    outcome: 'SUCCESS',
    occurred_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    integrity_hash: '3a8f5b4e9c1d2e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f',
    previous_integrity_hash: '2b7e4a3d8c0b1a6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e',
    reason: 'Issued B2B GST tax invoice for Demo Cauvery Components',
    metadata: {
      customer: 'Demo Cauvery Components',
      amount: '₹4,50,000',
      taxRate: '18% GST',
      placeOfSupply: 'Karnataka (29)'
    }
  },
  {
    id: 'f101-sahyadri-002',
    sequence_number: 47,
    organization_id: 'org-karnataka-001',
    actor_id: 'usr-raghavendra-201',
    actor_type: 'user',
    actor_display_name: 'Raghavendra Gowda',
    action: 'payment.allocated.v1',
    category: 'payments',
    resource_type: 'payment',
    resource_id: 'PAY-2026-0042',
    service_name: 'payments-service',
    outcome: 'SUCCESS',
    occurred_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    integrity_hash: '2b7e4a3d8c0b1a6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e',
    previous_integrity_hash: '1a6d3c2b7a9f0e5d6c7b8a9f0e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d',
    reason: 'Settled outstanding invoice via NEFT transfer',
    metadata: {
      payer: 'Demo Sahyadri Engineering',
      allocatedAmount: '₹2,10,000',
      utr: 'NEFT-KA-2026-987123',
      bank: 'Canara Bank, Bengaluru Branch'
    }
  },
  {
    id: 'f101-malnad-003',
    sequence_number: 46,
    organization_id: 'org-karnataka-001',
    actor_id: 'usr-nandini-301',
    actor_type: 'user',
    actor_display_name: 'Nandini Shetty',
    action: 'collection_promise.created.v1',
    category: 'collections',
    resource_type: 'collection_case',
    resource_id: 'CAS-2026-0015',
    service_name: 'collections-service',
    outcome: 'SUCCESS',
    occurred_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    integrity_hash: '1a6d3c2b7a9f0e5d6c7b8a9f0e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d',
    previous_integrity_hash: '0f5c2b1a6e8d9c4b5a6f7e8d9c0b1a2f3e4d5c6b7a8f9e0d1c2b3a4f5e6d7c8b',
    reason: 'Customer promised partial settlement by month end',
    metadata: {
      customer: 'Demo Malnad Agro Traders',
      promisedAmount: '₹1,20,000',
      promisedDate: '2026-11-30'
    }
  },
  {
    id: 'f101-security-004',
    sequence_number: 45,
    organization_id: 'org-karnataka-001',
    actor_id: 'usr-unauthorized-99',
    actor_type: 'user',
    actor_display_name: 'Unknown External Actor',
    action: 'invoices.void',
    category: 'security',
    resource_type: 'invoice',
    resource_id: 'INV-2026-0012',
    service_name: 'gateway',
    outcome: 'DENIED',
    occurred_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    integrity_hash: '0f5c2b1a6e8d9c4b5a6f7e8d9c0b1a2f3e4d5c6b7a8f9e0d1c2b3a4f5e6d7c8b',
    previous_integrity_hash: '9e4b1a0f5d7c8b3a4f5e6d7c8b9a0f1e2d3c4b5a6f7e8d9c0b1a2f3e4d5c6b7a',
    reason: 'Access denied: Missing invoices.void permission',
    metadata: {
      attemptedAction: 'invoices.void',
      ip: '103.21.144.12',
      deniedReason: 'RBAC_PERMISSION_MISSING'
    }
  },
  {
    id: 'f101-mysore-005',
    sequence_number: 44,
    organization_id: 'org-karnataka-001',
    actor_id: 'usr-meghana-401',
    actor_type: 'user',
    actor_display_name: 'Meghana Bhat',
    action: 'reconciliation.matched.v1',
    category: 'reconciliation',
    resource_type: 'bank_statement',
    resource_id: 'REC-2026-003',
    service_name: 'reconciliation-service',
    outcome: 'SUCCESS',
    occurred_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    integrity_hash: '9e4b1a0f5d7c8b3a4f5e6d7c8b9a0f1e2d3c4b5a6f7e8d9c0b1a2f3e4d5c6b7a',
    previous_integrity_hash: '8d3a0f9e4c6b7a2f3e4d5c6b7a8f9e0d1c2b3a4f5e6d7c8b9a0f1e2d3c4b5a6f',
    reason: 'Rule 1 exact bank transaction match verified',
    metadata: {
      account: 'Demo Mysore Silk Weavers Current A/C',
      matchedAmount: '₹85,000',
      confidence: 100
    }
  }
];

const MOCK_SUMMARY = {
  totalEvents: 48,
  securityAlertsCount: 1,
  outcomeBreakdown: {
    SUCCESS: 47,
    FAILURE: 0,
    DENIED: 1,
    ERROR: 0
  },
  categoryBreakdown: {
    billing: 18,
    payments: 14,
    collections: 8,
    reconciliation: 5,
    security: 3
  }
};

export function AuditPage() {
  const { token: authToken, activeOrgId } = useAuth();
  const token = authToken || '';
  const organizationId = activeOrgId || '';

  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const loadAuditData = async () => {
    if (!token || !organizationId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [sumRes, evRes] = await Promise.all([
        fetchAuditDashboard(token, organizationId).catch(() => ({ data: null })),
        fetchAuditEvents({ limit: 50 }, token, organizationId).catch(() => ({ data: [] }))
      ]);

      setSummary(sumRes?.data || null);
      setEvents(Array.isArray(evRes?.data) ? evRes.data : []);
    } catch {
      setSummary(null);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuditData();
  }, [token, organizationId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-sm">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Audit & Governance</h1>
              <p className="text-xs text-slate-400">
                Cryptographically verifiable, immutable ledger with SHA-256 hash chaining and automated redaction
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadAuditData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Dashboard Metrics */}
      <AuditDashboard
        summary={summary}
        onOpenVerify={() => setShowVerifyModal(true)}
        onOpenExport={() => setShowExportModal(true)}
      />

      {/* Audit Log Table */}
      <AuditLogTable
        events={events}
        loading={loading}
        onSelectEvent={(event) => setSelectedEvent(event)}
      />

      {/* Modals */}
      {selectedEvent && (
        <AuditDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      )}

      {showVerifyModal && (
        <IntegrityVerificationModal
          token={token}
          organizationId={organizationId}
          onClose={() => setShowVerifyModal(false)}
        />
      )}

      {showExportModal && (
        <AuditExportModal
          token={token}
          organizationId={organizationId}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </div>
  );
}
