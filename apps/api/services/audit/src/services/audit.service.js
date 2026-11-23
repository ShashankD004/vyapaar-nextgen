import crypto from 'node:crypto';
import { Op } from 'sequelize';
import { AuditEvent, OutboxEvent, withTransaction } from '../models/index.js';
import { AUDIT_EVENTS, GENESIS_HASH } from '../constants/audit.constants.js';
import { deepRedact } from '../utils/redactor.js';
import { calculateEventHash, verifyEventIntegrity } from '../utils/hash-chain.js';
import { NotFoundError } from '@vyapaar/shared';

export class AuditService {
  /**
   * Persists an immutable audit event with redaction and SHA-256 hash chaining.
   */
  static async recordEvent(eventData, externalTx = null) {
    const execute = async (tx) => {
      const orgId = eventData.organization_id;
      if (!orgId) throw new Error('organization_id is required to record audit event');

      // 1. Redact all payload fields
      const cleanMetadata = eventData.metadata ? deepRedact(eventData.metadata) : null;
      const cleanBeforeSnapshot = eventData.before_snapshot ? deepRedact(eventData.before_snapshot) : null;
      const cleanAfterSnapshot = eventData.after_snapshot ? deepRedact(eventData.after_snapshot) : null;
      const cleanReason = eventData.reason ? String(deepRedact(eventData.reason)) : null;

      // 2. Fetch the latest event for this tenant stream to obtain sequence and previous hash
      const latest = await AuditEvent.findOne({
        where: { organization_id: orgId },
        order: [['sequence_number', 'DESC']],
        transaction: tx
      });

      let sequenceNumber = 1;
      let previousHash = GENESIS_HASH;

      if (latest) {
        sequenceNumber = Number(latest.sequence_number) + 1;
        previousHash = latest.integrity_hash;
      }

      const occurredAt = eventData.occurred_at ? new Date(eventData.occurred_at) : new Date();
      const recordedAt = new Date();

      // 3. Compute SHA-256 integrity hash
      const eventToHash = {
        organization_id: orgId,
        sequence_number: sequenceNumber,
        actor_id: eventData.actor_id || 'system',
        actor_type: eventData.actor_type || 'user',
        action: eventData.action,
        category: eventData.category || 'general',
        resource_type: eventData.resource_type,
        resource_id: eventData.resource_id || null,
        service_name: eventData.service_name || 'audit-service',
        outcome: eventData.outcome || 'SUCCESS',
        occurred_at: occurredAt,
        correlation_id: eventData.correlation_id || null,
        reason: cleanReason,
        metadata: cleanMetadata,
        before_snapshot: cleanBeforeSnapshot,
        after_snapshot: cleanAfterSnapshot,
        previous_integrity_hash: previousHash
      };

      const integrityHash = calculateEventHash(eventToHash);

      // 4. Create immutable AuditEvent record
      const createdEvent = await AuditEvent.create(
        {
          id: eventData.id || crypto.randomUUID(),
          organization_id: orgId,
          sequence_number: sequenceNumber,
          actor_id: eventData.actor_id || 'system',
          actor_type: eventData.actor_type || 'user',
          actor_display_name: eventData.actor_display_name || null,
          action: eventData.action,
          category: eventData.category || 'general',
          resource_type: eventData.resource_type,
          resource_id: eventData.resource_id || null,
          service_name: eventData.service_name || 'audit-service',
          outcome: eventData.outcome || 'SUCCESS',
          occurred_at: occurredAt,
          recorded_at: recordedAt,
          correlation_id: eventData.correlation_id || null,
          trace_id: eventData.trace_id || null,
          request_id: eventData.request_id || null,
          source_ip: eventData.source_ip || null,
          user_agent: eventData.user_agent || null,
          reason: cleanReason,
          metadata: cleanMetadata,
          before_snapshot: cleanBeforeSnapshot,
          after_snapshot: cleanAfterSnapshot,
          schema_version: eventData.schema_version || 1,
          source_event_id: eventData.source_event_id || null,
          integrity_hash: integrityHash,
          previous_integrity_hash: previousHash
        },
        { transaction: tx }
      );

      // 5. Publish to Outbox
      await OutboxEvent.create(
        {
          id: crypto.randomUUID(),
          aggregate_type: 'audit_event',
          aggregate_id: createdEvent.id,
          event_type: AUDIT_EVENTS.EVENT_RECORDED,
          payload: {
            id: createdEvent.id,
            organization_id: createdEvent.organization_id,
            sequence_number: createdEvent.sequence_number,
            action: createdEvent.action,
            category: createdEvent.category,
            resource_type: createdEvent.resource_type,
            resource_id: createdEvent.resource_id,
            outcome: createdEvent.outcome,
            occurred_at: createdEvent.occurred_at,
            integrity_hash: createdEvent.integrity_hash
          },
          status: 'PENDING'
        },
        { transaction: tx }
      );

      return createdEvent;
    };

    if (externalTx) {
      return execute(externalTx);
    }
    return withTransaction(execute);
  }

  /**
   * Multidimensional query and search for audit events
   */
  static async queryEvents(organizationId, filters = {}) {
    const {
      page = 1,
      limit = 20,
      actor_id,
      actor_type,
      action,
      category,
      resource_type,
      resource_id,
      service_name,
      outcome,
      start_date,
      end_date,
      correlation_id,
      search
    } = filters;

    const where = { organization_id: organizationId };

    if (actor_id) where.actor_id = actor_id;
    if (actor_type) where.actor_type = actor_type;
    if (action) where.action = action;
    if (category) where.category = category;
    if (resource_type) where.resource_type = resource_type;
    if (resource_id) where.resource_id = resource_id;
    if (service_name) where.service_name = service_name;
    if (outcome) where.outcome = outcome;
    if (correlation_id) where.correlation_id = correlation_id;

    if (start_date && end_date) {
      where.occurred_at = {
        [Op.between]: [new Date(start_date), new Date(end_date)]
      };
    } else if (start_date) {
      where.occurred_at = { [Op.gte]: new Date(start_date) };
    } else if (end_date) {
      where.occurred_at = { [Op.lte]: new Date(end_date) };
    }

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      where[Op.or] = [
        { action: { [Op.like]: term } },
        { resource_type: { [Op.like]: term } },
        { resource_id: { [Op.like]: term } },
        { actor_display_name: { [Op.like]: term } },
        { reason: { [Op.like]: term } }
      ];
    }

    const offset = (Number(page) - 1) * Number(limit);

    const { count, rows } = await AuditEvent.findAndCountAll({
      where,
      limit: Number(limit),
      offset: Number(offset),
      order: [
        ['occurred_at', 'DESC'],
        ['sequence_number', 'DESC']
      ]
    });

    return {
      events: rows,
      pagination: {
        totalCount: count,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(count / Number(limit))
      }
    };
  }

  /**
   * Retrieves single audit event by ID with integrity verification
   */
  static async getEventById(organizationId, id) {
    const event = await AuditEvent.findOne({
      where: {
        id,
        organization_id: organizationId
      }
    });

    if (!event) {
      throw new NotFoundError(`Audit event with ID ${id} not found`);
    }

    const isValid = verifyEventIntegrity(event);

    return {
      event,
      integrity: {
        verified: isValid,
        hash: event.integrity_hash,
        previous_hash: event.previous_integrity_hash,
        sequence_number: event.sequence_number
      }
    };
  }

  /**
   * Aggregates compliance metrics and activity dashboard summary
   */
  static async getDashboardSummary(organizationId) {
    const totalEvents = await AuditEvent.count({ where: { organization_id: organizationId } });

    // Outcome counts
    const outcomes = await AuditEvent.findAll({
      where: { organization_id: organizationId },
      attributes: ['outcome', [AuditEvent.sequelize.fn('COUNT', AuditEvent.sequelize.col('id')), 'count']],
      group: ['outcome'],
      raw: true
    });

    const outcomeBreakdown = {
      SUCCESS: 0,
      FAILURE: 0,
      DENIED: 0,
      ERROR: 0
    };
    for (const row of outcomes) {
      if (outcomeBreakdown[row.outcome] !== undefined) {
        outcomeBreakdown[row.outcome] = parseInt(row.count, 10);
      }
    }

    // Category breakdown
    const categories = await AuditEvent.findAll({
      where: { organization_id: organizationId },
      attributes: ['category', [AuditEvent.sequelize.fn('COUNT', AuditEvent.sequelize.col('id')), 'count']],
      group: ['category'],
      raw: true
    });

    const categoryBreakdown = {};
    for (const row of categories) {
      categoryBreakdown[row.category] = parseInt(row.count, 10);
    }

    // Security alerts: outcome IN ('DENIED', 'FAILURE') or category = 'security'
    const securityAlertsCount = await AuditEvent.count({
      where: {
        organization_id: organizationId,
        [Op.or]: [
          { outcome: { [Op.in]: ['DENIED', 'FAILURE', 'ERROR'] } },
          { category: 'security' }
        ]
      }
    });

    // Recent 10 events
    const recentActivity = await AuditEvent.findAll({
      where: { organization_id: organizationId },
      limit: 10,
      order: [
        ['occurred_at', 'DESC'],
        ['sequence_number', 'DESC']
      ]
    });

    return {
      totalEvents,
      securityAlertsCount,
      outcomeBreakdown,
      categoryBreakdown,
      recentActivity
    };
  }
}
