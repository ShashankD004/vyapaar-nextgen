import { DeliveryAttemptRepository } from '../repositories/delivery-attempt.repository.js';
import { RequestRepository } from '../repositories/request.repository.js';
import { ActivityRepository } from '../repositories/activity.repository.js';
import { OutboxEvent } from '../models/index.js';
import { COMMUNICATION_STATUSES, ATTEMPT_STATUSES, ACTIVITY_TYPES, DOMAIN_EVENTS } from '../constants/communications.constants.js';
import { logger, BadRequestError, NotFoundError } from '@vyapaar/shared';

export class DeliveryService {
  /**
   * Records a provider dispatch attempt and handles retry or failure logic
   */
  static async recordAttempt(request, providerResponse, options = {}) {
    const { transaction } = options;
    const attemptNumber = (request.retry_count || 0) + 1;

    let attemptStatus = ATTEMPT_STATUSES.SUCCESS;
    let newCommStatus = COMMUNICATION_STATUSES.SUBMITTED;

    if (!providerResponse.success) {
      const isPermanent =
        providerResponse.errorCode === 'INVALID_RECIPIENT' ||
        providerResponse.errorCode === 'INVALID_PHONE_NUMBER' ||
        providerResponse.errorCode === 'NOT_A_WHATSAPP_USER';

      attemptStatus = isPermanent ? ATTEMPT_STATUSES.PERMANENT_FAILURE : ATTEMPT_STATUSES.TEMPORARY_FAILURE;

      // Check retry eligibility
      if (!isPermanent && attemptNumber < request.max_retries) {
        newCommStatus = COMMUNICATION_STATUSES.QUEUED;
        const backoffMs = Math.min(300000, 1000 * Math.pow(2, attemptNumber)); // Exponential backoff up to 5 mins
        request.next_retry_at = new Date(Date.now() + backoffMs);
      } else {
        newCommStatus = COMMUNICATION_STATUSES.FAILED;
        request.failed_at = new Date();
        request.failure_reason = providerResponse.errorMessage || 'Dispatch failed and retries exhausted';
      }
    } else {
      // Provider accepted request for dispatch
      newCommStatus = COMMUNICATION_STATUSES.ACCEPTED_BY_PROVIDER;
      request.provider_message_id = providerResponse.providerMessageId;
      request.provider_name = providerResponse.rawResponse?.providerName || request.provider_name;
    }

    request.communication_status = newCommStatus;
    request.retry_count = attemptNumber;
    request.submitted_at = new Date();
    await request.save({ transaction });

    // Record delivery attempt audit log
    await DeliveryAttemptRepository.create({
      organization_id: request.organization_id,
      communication_id: request.id,
      provider_name: providerResponse.rawResponse?.providerName || request.provider_name || 'unknown_provider',
      provider_message_id: providerResponse.providerMessageId,
      attempt_number: attemptNumber,
      attempt_status: attemptStatus,
      attempted_at: new Date(),
      delivered_at: providerResponse.status === 'delivered' ? new Date() : null,
      failure_code: providerResponse.errorCode || null,
      failure_reason: providerResponse.errorMessage || null,
      provider_response: providerResponse.rawResponse || null
    }, { transaction });

    // Log activity
    await ActivityRepository.log({
      organization_id: request.organization_id,
      communication_id: request.id,
      customer_id: request.customer_id,
      activity_type: providerResponse.success ? ACTIVITY_TYPES.SUBMITTED : ACTIVITY_TYPES.FAILED,
      title: providerResponse.success ? 'Message Submitted to Provider' : 'Dispatch Attempt Failed',
      description: providerResponse.success
        ? `Submitted via ${request.channel} (${providerResponse.providerMessageId})`
        : `Attempt ${attemptNumber} failed: ${providerResponse.errorMessage || 'Provider rejection'}`,
      metadata: { providerResponse, attemptNumber, newStatus: newCommStatus }
    }, { transaction });

    return request;
  }

  /**
   * Manually retry a failed or queued communication
   */
  static async retryMessage(id, organizationId, options = {}) {
    const request = await RequestRepository.findById(id, organizationId, options);
    if (!request) {
      throw new NotFoundError(`Communication ${id} not found`);
    }

    if (request.communication_status === COMMUNICATION_STATUSES.DELIVERED) {
      throw new BadRequestError('Cannot retry a message that has already been delivered');
    }

    request.communication_status = COMMUNICATION_STATUSES.QUEUED;
    request.next_retry_at = new Date();
    await request.save(options);

    await ActivityRepository.log({
      organization_id: organizationId,
      communication_id: request.id,
      customer_id: request.customer_id,
      activity_type: ACTIVITY_TYPES.RETRY_SCHEDULED,
      title: 'Manual Retry Scheduled',
      description: 'Communication queued for immediate retry by authorized user'
    }, options);

    return request;
  }

  /**
   * Cancel a scheduled or queued communication
   */
  static async cancelMessage(id, organizationId, reason = 'Cancelled by user', options = {}) {
    const request = await RequestRepository.findById(id, organizationId, options);
    if (!request) {
      throw new NotFoundError(`Communication ${id} not found`);
    }

    if (request.communication_status === COMMUNICATION_STATUSES.DELIVERED ||
        request.communication_status === COMMUNICATION_STATUSES.SUBMITTED) {
      throw new BadRequestError(`Cannot cancel communication in ${request.communication_status} state`);
    }

    request.communication_status = COMMUNICATION_STATUSES.CANCELLED;
    request.failure_reason = reason;
    await request.save(options);

    await ActivityRepository.log({
      organization_id: organizationId,
      communication_id: request.id,
      customer_id: request.customer_id,
      activity_type: ACTIVITY_TYPES.CANCELLED,
      title: 'Communication Cancelled',
      description: reason
    }, options);

    await OutboxEvent.create({
      aggregate_type: 'communication',
      aggregate_id: request.id,
      event_type: DOMAIN_EVENTS.CANCELLED,
      payload: {
        id: request.id,
        organization_id: organizationId,
        communication_reference: request.communication_reference,
        reason
      }
    }, options);

    return request;
  }
}
