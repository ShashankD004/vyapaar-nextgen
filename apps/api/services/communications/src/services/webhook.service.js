import { RequestRepository } from '../repositories/request.repository.js';
import { ActivityRepository } from '../repositories/activity.repository.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { providerRegistry } from '../providers/provider.registry.js';
import { config } from '../config/env.js';
import { COMMUNICATION_STATUSES, ACTIVITY_TYPES, DOMAIN_EVENTS } from '../constants/communications.constants.js';
import { logger, BadRequestError, NotFoundError } from '@vyapaar/shared';

export class WebhookService {
  /**
   * Process incoming provider delivery status webhook callback
   */
  static async handleWebhook(providerName, headers, rawBody, body) {
    const provider = providerRegistry.getProvider(providerName.includes('wa') ? 'whatsapp' : (providerName.includes('sms') ? 'sms' : 'email'));

    // Signature verification
    const isValidSignature = provider.verifyWebhookSignature(headers, rawBody, config.webhookSecret);
    if (!isValidSignature) {
      logger.warn(`[Webhook] Invalid signature from provider ${providerName}`);
      throw new BadRequestError('Invalid provider webhook signature');
    }

    const normalized = provider.parseWebhookPayload(body);
    if (!normalized.providerMessageId) {
      logger.warn('[Webhook] Missing providerMessageId in callback payload');
      return { processed: false, reason: 'Missing message identifier' };
    }

    const request = await RequestRepository.findByProviderMessageId(normalized.providerMessageId);
    if (!request) {
      logger.info(`[Webhook] No communication found for providerMessageId: ${normalized.providerMessageId}`);
      return { processed: false, reason: 'Unknown provider message id' };
    }

    if (request.communication_status === COMMUNICATION_STATUSES.DELIVERED) {
      return { processed: true, message: 'Already marked delivered' };
    }

    const isDelivered = normalized.status === 'delivered';
    request.communication_status = isDelivered ? COMMUNICATION_STATUSES.DELIVERED : COMMUNICATION_STATUSES.FAILED;

    if (isDelivered) {
      request.delivered_at = normalized.deliveredAt || new Date();
    } else {
      request.failed_at = new Date();
      request.failure_reason = normalized.failureReason || 'Provider reported delivery failure';
    }

    await request.save();

    // Log Activity
    await ActivityRepository.log({
      organization_id: request.organization_id,
      communication_id: request.id,
      customer_id: request.customer_id,
      activity_type: isDelivered ? ACTIVITY_TYPES.DELIVERED : ACTIVITY_TYPES.FAILED,
      title: isDelivered ? 'Delivery Confirmed' : 'Delivery Failed',
      description: isDelivered
        ? `Delivered to recipient at ${request.delivered_at}`
        : `Provider failure: ${request.failure_reason}`,
      metadata: { webhookPayload: body, normalized }
    });

    // Publish event
    await OutboxEvent.create({
      aggregate_type: 'communication',
      aggregate_id: request.id,
      event_type: isDelivered ? DOMAIN_EVENTS.DELIVERED : DOMAIN_EVENTS.FAILED,
      payload: {
        id: request.id,
        organization_id: request.organization_id,
        communication_reference: request.communication_reference,
        channel: request.channel,
        recipient_address: request.recipient_address,
        delivered_at: request.delivered_at,
        failure_reason: request.failure_reason
      }
    });

    return { processed: true, status: request.communication_status };
  }
}
