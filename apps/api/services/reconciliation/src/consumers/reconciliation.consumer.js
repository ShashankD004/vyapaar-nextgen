import { ProcessedEvent, ReconciliationMatch, ReconciliationException, BankTransaction, ReconciliationActivity } from '../models/index.js';
import { TenantStatusService } from '../services/tenant-status.service.js';
import { logger } from '@vyapaar/shared';
import { sequelize } from '../config/database.js';

export class ReconciliationConsumer {
  static async handleInboundEvent(eventPayload) {
    if (!eventPayload || !eventPayload.id) return;

    const eventId = eventPayload.id;
    const eventType = eventPayload.type || '';

    // 1. Idempotency Check
    const alreadyProcessed = await ProcessedEvent.findOne({
      where: { event_id: eventId }
    });
    if (alreadyProcessed) {
      logger.info(`[Consumer] Duplicate event ignored: ${eventId}`);
      return;
    }

    try {
      // 2. Organization Suspension
      if (eventType.includes('organization.suspended')) {
        const orgId = eventPayload.data?.id;
        if (orgId) {
          await TenantStatusService.setOrganizationStatus(orgId, 'suspended');
          logger.info(`[Consumer] Tenant suspended in cache: ${orgId}`);
        }
      }

      // 3. Organization Reactivation
      if (eventType.includes('organization.reactivated')) {
        const orgId = eventPayload.data?.id;
        if (orgId) {
          await TenantStatusService.setOrganizationStatus(orgId, 'active');
          logger.info(`[Consumer] Tenant reactivated in cache: ${orgId}`);
        }
      }

      // 4. Payment Reversal / Allocation Reversal
      // If a payment that was previously matched is reversed in Payments microservice,
      // reconciliation must update the match status to 'requires_review' or 'reversed',
      // restore bank transaction to 'unmatched', create an exception, and log activity!
      if (eventType.includes('payment.reversed') || eventType.includes('allocation_reversed')) {
        const paymentId = eventPayload.data?.id || eventPayload.data?.paymentId;
        const orgId = eventPayload.data?.organizationId;

        if (paymentId && orgId) {
          await sequelize.transaction(async (t) => {
            const matches = await ReconciliationMatch.findAll({
              where: {
                payment_id: paymentId,
                organization_id: orgId,
                match_status: ['suggested', 'confirmed', 'approved']
              },
              transaction: t
            });

            for (const match of matches) {
              match.match_status = 'reversed';
              match.reversal_reason = `Underlying payment was reversed in Payments microservice (${eventType})`;
              match.reversed_at = new Date();
              await match.save({ transaction: t });

              // Reset bank transaction
              await BankTransaction.update(
                { matching_status: 'unmatched' },
                { where: { id: match.bank_transaction_id }, transaction: t }
              );

              // Create discrepancy exception
              await ReconciliationException.create(
                {
                  organization_id: orgId,
                  reconciliation_session_id: match.reconciliation_session_id,
                  bank_transaction_id: match.bank_transaction_id,
                  payment_id: paymentId,
                  exception_type: 'reversal_discrepancy',
                  severity: 'high',
                  description: `Payment ${match.payment_reference_snapshot || paymentId} was reversed externally. Match marked as reversed.`,
                  discrepancy_amount: match.matched_amount,
                  currency: match.currency,
                  resolution_status: 'open'
                },
                { transaction: t }
              );

              // Record audit activity
              await ReconciliationActivity.create(
                {
                  organization_id: orgId,
                  session_id: match.reconciliation_session_id,
                  bank_transaction_id: match.bank_transaction_id,
                  match_id: match.id,
                  activity_type: 'MATCH_AUTO_REVERSED_ON_PAYMENT_REVERSAL',
                  title: 'Match Reversed on External Payment Reversal',
                  description: `Reconciliation match ${match.id} reversed due to inbound payment reversal event`,
                  correlation_id: eventPayload.correlationId || eventId
                },
                { transaction: t }
              );
            }
          });
        }
      }

      // Record processed event
      await ProcessedEvent.create({
        event_id: eventId,
        event_type: eventType,
        processed_at: new Date()
      });
    } catch (err) {
      logger.error(`[Consumer] Error processing event ${eventId}:`, err);
      throw err;
    }
  }
}

export const handleInboundEvent = ReconciliationConsumer.handleInboundEvent;
