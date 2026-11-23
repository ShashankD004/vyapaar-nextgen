import { AuditService } from './audit.service.js';

export class ExportService {
  /**
   * Controlled export of audit records to CSV or JSON with self-auditing.
   */
  static async exportAuditEvents(organizationId, filters = {}, actorContext = {}) {
    const { format = 'csv', limit = 5000, ...queryFilters } = filters;

    // Fetch matched events
    const { events } = await AuditService.queryEvents(organizationId, {
      ...queryFilters,
      page: 1,
      limit
    });

    // Self-Audit: record the export action itself
    await AuditService.recordEvent({
      organization_id: organizationId,
      actor_id: actorContext.id || 'system',
      actor_type: actorContext.actorType || 'user',
      actor_display_name: actorContext.name || 'Compliance Officer',
      action: 'audit.export',
      category: 'security',
      resource_type: 'audit_log',
      resource_id: null,
      service_name: 'audit-service',
      outcome: 'SUCCESS',
      reason: `Authorized audit log export of ${events.length} records in ${format.toUpperCase()} format`,
      metadata: {
        exported_count: events.length,
        format,
        requested_filters: queryFilters
      }
    });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    if (format === 'json') {
      const sanitized = events.map((e) => ({
        id: e.id,
        sequence_number: e.sequence_number,
        occurred_at: e.occurred_at,
        recorded_at: e.recorded_at,
        actor_id: e.actor_id,
        actor_type: e.actor_type,
        actor_display_name: e.actor_display_name,
        action: e.action,
        category: e.category,
        resource_type: e.resource_type,
        resource_id: e.resource_id,
        service_name: e.service_name,
        outcome: e.outcome,
        reason: e.reason,
        metadata: e.metadata,
        integrity_hash: e.integrity_hash,
        previous_integrity_hash: e.previous_integrity_hash
      }));

      return {
        filename: `audit-export-${organizationId}-${timestamp}.json`,
        contentType: 'application/json',
        data: JSON.stringify(sanitized, null, 2),
        count: events.length
      };
    }

    // Default: CSV formatting
    const headers = [
      'ID',
      'Sequence',
      'Occurred At',
      'Actor ID',
      'Actor Type',
      'Actor Name',
      'Action',
      'Category',
      'Resource Type',
      'Resource ID',
      'Service',
      'Outcome',
      'Integrity Hash',
      'Previous Hash'
    ];

    const rows = events.map((e) => [
      `"${e.id}"`,
      e.sequence_number,
      `"${new Date(e.occurred_at).toISOString()}"`,
      `"${e.actor_id}"`,
      `"${e.actor_type}"`,
      `"${(e.actor_display_name || '').replace(/"/g, '""')}"`,
      `"${e.action}"`,
      `"${e.category}"`,
      `"${e.resource_type}"`,
      `"${e.resource_id || ''}"`,
      `"${e.service_name}"`,
      `"${e.outcome}"`,
      `"${e.integrity_hash}"`,
      `"${e.previous_integrity_hash}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    return {
      filename: `audit-export-${organizationId}-${timestamp}.csv`,
      contentType: 'text/csv',
      data: csvContent,
      count: events.length
    };
  }
}
