import crypto from 'node:crypto';
import { Op } from 'sequelize';
import { AuditEvent, AuditIntegrityCheckpoint, OutboxEvent, withTransaction } from '../models/index.js';
import { AUDIT_EVENTS, CHECKPOINT_STATUSES, GENESIS_HASH } from '../constants/audit.constants.js';
import { verifyEventChain } from '../utils/hash-chain.js';

export class IntegrityService {
  /**
   * Cryptographically verifies the audit event hash-chain for an organization.
   * Detects tampering, hash mismatches, or broken chain links.
   */
  static async verifyTenantStream(organizationId, options = {}) {
    const { from_sequence, to_sequence, limit = 1000 } = options;

    const where = { organization_id: organizationId };
    if (from_sequence && to_sequence) {
      where.sequence_number = { [Op.between]: [from_sequence, to_sequence] };
    } else if (from_sequence) {
      where.sequence_number = { [Op.gte]: from_sequence };
    } else if (to_sequence) {
      where.sequence_number = { [Op.lte]: to_sequence };
    }

    const events = await AuditEvent.findAll({
      where,
      limit: Number(limit),
      order: [['sequence_number', 'ASC']]
    });

    if (events.length === 0) {
      return {
        status: CHECKPOINT_STATUSES.VALID,
        event_count: 0,
        message: 'No events found in the specified sequence range'
      };
    }

    // Determine initial previous hash
    let initialPreviousHash = GENESIS_HASH;
    const firstSeq = Number(events[0].sequence_number);
    if (firstSeq > 1) {
      const priorEvent = await AuditEvent.findOne({
        where: {
          organization_id: organizationId,
          sequence_number: firstSeq - 1
        }
      });
      if (priorEvent) {
        initialPreviousHash = priorEvent.integrity_hash;
      }
    }

    // Verify hash chain
    const verification = verifyEventChain(events, initialPreviousHash);

    const checkpoint = await withTransaction(async (tx) => {
      const lastCheckpoint = await AuditIntegrityCheckpoint.findOne({
        where: { organization_id: organizationId },
        order: [['checkpoint_sequence', 'DESC']],
        transaction: tx
      });

      const nextCheckpointSeq = lastCheckpoint ? lastCheckpoint.checkpoint_sequence + 1 : 1;
      const headEvent = events[events.length - 1];
      const status = verification.valid ? CHECKPOINT_STATUSES.VALID : CHECKPOINT_STATUSES.TAMPERED;

      const createdCheckpoint = await AuditIntegrityCheckpoint.create(
        {
          id: crypto.randomUUID(),
          organization_id: organizationId,
          checkpoint_sequence: nextCheckpointSeq,
          stream_scope: 'tenant',
          head_event_id: headEvent.id,
          head_hash: headEvent.integrity_hash,
          event_count: events.length,
          verified_at: new Date(),
          status,
          details: verification.valid ? null : verification
        },
        { transaction: tx }
      );

      // Emits verification event in outbox
      await OutboxEvent.create(
        {
          id: crypto.randomUUID(),
          aggregate_type: 'audit_integrity',
          aggregate_id: createdCheckpoint.id,
          event_type: AUDIT_EVENTS.INTEGRITY_VERIFIED,
          payload: {
            checkpoint_id: createdCheckpoint.id,
            organization_id: organizationId,
            status,
            event_count: events.length,
            head_hash: headEvent.integrity_hash
          },
          status: 'PENDING'
        },
        { transaction: tx }
      );

      return createdCheckpoint;
    });

    return {
      status: checkpoint.status,
      valid: verification.valid,
      event_count: events.length,
      from_sequence: events[0].sequence_number,
      to_sequence: events[events.length - 1].sequence_number,
      head_event_id: checkpoint.head_event_id,
      head_hash: checkpoint.head_hash,
      checkpoint_id: checkpoint.id,
      checkpoint_sequence: checkpoint.checkpoint_sequence,
      verified_at: checkpoint.verified_at,
      details: verification.valid ? null : verification
    };
  }

  /**
   * Lists cryptographic verification checkpoints
   */
  static async listCheckpoints(organizationId, limit = 20) {
    return AuditIntegrityCheckpoint.findAll({
      where: { organization_id: organizationId },
      limit: Number(limit),
      order: [['checkpoint_sequence', 'DESC']]
    });
  }
}
