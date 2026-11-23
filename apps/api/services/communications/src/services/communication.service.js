import { RequestRepository } from '../repositories/request.repository.js';
import { SequenceRepository } from '../repositories/sequence.repository.js';
import { TemplateRepository } from '../repositories/template.repository.js';
import { ActivityRepository } from '../repositories/activity.repository.js';
import { PreferenceService } from './preference.service.js';
import { DeliveryService } from './delivery.service.js';
import { providerRegistry } from '../providers/provider.registry.js';
import { TemplateEngine } from '../templates/template-engine.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import {
  formatIndianPhoneNumber,
  isQuietHours
} from '../utils/indian-localization.js';
import {
  CHANNELS,
  COMMUNICATION_CATEGORIES,
  COMMUNICATION_STATUSES,
  ACTIVITY_TYPES,
  DOMAIN_EVENTS
} from '../constants/communications.constants.js';
import { BadRequestError, logger } from '@vyapaar/shared';

export class CommunicationService {
  /**
   * Main entrypoint for requesting and dispatching a communication
   */
  static async sendCommunication(organizationId, payload, options = {}) {
    const {
      customerId = null,
      recipientName,
      recipientAddress,
      channel,
      communicationType,
      communicationCategory = COMMUNICATION_CATEGORIES.TRANSACTIONAL,
      templateId = null,
      templateCode = null,
      language = 'en',
      subject = null,
      body = null,
      variables = {},
      contentReference = null,
      scheduledAt = null,
      idempotencyKey = null,
      userId = null,
      correlationId = null
    } = payload;

    // 1. Idempotency Check
    if (idempotencyKey) {
      const existing = await RequestRepository.findByIdempotencyKey(idempotencyKey, organizationId);
      if (existing) {
        logger.info(`[CommunicationService] Idempotency hit for key ${idempotencyKey}`);
        return existing;
      }
    }

    // 2. Validate and Normalize Recipient Address
    let normalizedAddress = recipientAddress;
    if (channel === CHANNELS.SMS || channel === CHANNELS.WHATSAPP) {
      normalizedAddress = formatIndianPhoneNumber(recipientAddress);
      if (!normalizedAddress) {
        throw new BadRequestError(`Invalid Indian phone number: ${recipientAddress}. Must be a valid 10-digit mobile number with or without +91.`);
      }
    } else if (channel === CHANNELS.EMAIL) {
      if (!recipientAddress || !recipientAddress.includes('@')) {
        throw new BadRequestError(`Invalid email address: ${recipientAddress}`);
      }
      normalizedAddress = recipientAddress.toLowerCase().trim();
    }

    // 3. Consent and Opt-out Check
    const consentCheck = await PreferenceService.checkCanCommunicate(
      organizationId,
      customerId,
      channel,
      communicationCategory
    );

    // 4. Quiet Hours Check for Non-Urgent/Promotional Communications
    let isSuppressed = !consentCheck.allowed;
    let suppressionReason = consentCheck.allowed ? null : consentCheck.reason;

    if (!isSuppressed && communicationCategory === COMMUNICATION_CATEGORIES.PROMOTIONAL) {
      if (isQuietHours()) {
        isSuppressed = true;
        suppressionReason = 'Message suppressed due to Indian TRAI quiet hours (9:00 PM to 8:00 AM IST)';
      }
    }

    // 5. Template Resolution & Variable Rendering
    let renderedSubject = subject;
    let renderedContent = body;
    let resolvedTemplate = null;

    if (templateId) {
      resolvedTemplate = await TemplateRepository.findById(templateId, organizationId);
    } else if (templateCode) {
      resolvedTemplate = await TemplateRepository.findByCode(organizationId, templateCode, language);
      if (!resolvedTemplate && language !== 'en') {
        // Fallback to English template if regional language variant is missing
        resolvedTemplate = await TemplateRepository.findByCode(organizationId, templateCode, 'en');
      }
    }

    if (resolvedTemplate) {
      renderedContent = TemplateEngine.render(resolvedTemplate.body_template, variables);
      if (resolvedTemplate.subject_template) {
        renderedSubject = TemplateEngine.render(resolvedTemplate.subject_template, variables);
      }
    }

    if (!renderedContent) {
      throw new BadRequestError('Rendered content is empty. Provide a valid template or message body.');
    }

    // 6. Generate Reference Number
    const communicationReference = await SequenceRepository.getNextReference(organizationId);

    // 7. Persist Communication Request
    const initialStatus = isSuppressed
      ? COMMUNICATION_STATUSES.SUPPRESSED
      : (scheduledAt ? COMMUNICATION_STATUSES.PENDING : COMMUNICATION_STATUSES.QUEUED);

    const commRequest = await RequestRepository.create({
      organization_id: organizationId,
      customer_id: customerId,
      communication_reference: communicationReference,
      recipient_name: recipientName,
      recipient_address: normalizedAddress,
      channel,
      communication_type: communicationType,
      communication_category: communicationCategory,
      template_id: resolvedTemplate ? resolvedTemplate.id : null,
      template_version: resolvedTemplate ? resolvedTemplate.version : 1,
      language: resolvedTemplate ? resolvedTemplate.language : language,
      subject: renderedSubject,
      rendered_content: renderedContent,
      content_reference: contentReference,
      communication_status: initialStatus,
      scheduled_at: scheduledAt ? new Date(scheduledAt) : null,
      failure_reason: suppressionReason,
      created_by: userId,
      correlation_id: correlationId,
      idempotency_key: idempotencyKey
    });

    // 8. Log Initial Activity
    await ActivityRepository.log({
      organization_id: organizationId,
      communication_id: commRequest.id,
      customer_id: customerId,
      activity_type: isSuppressed ? ACTIVITY_TYPES.CANCELLED : ACTIVITY_TYPES.REQUESTED,
      title: isSuppressed ? 'Communication Suppressed' : 'Communication Requested',
      description: isSuppressed
        ? `Communication blocked: ${suppressionReason}`
        : `Request created via ${channel} to ${recipientName} (${normalizedAddress})`,
      actor_id: userId,
      correlation_id: correlationId
    });

    // 9. If suppressed or scheduled, do not dispatch immediately
    if (isSuppressed || scheduledAt) {
      return commRequest;
    }

    // 10. Dispatch to Provider
    const provider = providerRegistry.getProvider(channel);
    try {
      const providerResponse = await provider.send({
        to: normalizedAddress,
        recipientName,
        subject: renderedSubject,
        body: renderedContent,
        templateId: resolvedTemplate?.provider_template_id || null,
        metadata: {
          communicationId: commRequest.id,
          communicationReference,
          organizationId,
          customerId
        }
      });

      await DeliveryService.recordAttempt(commRequest, providerResponse, options);

      // 11. Transactional Outbox Event
      await OutboxEvent.create({
        aggregate_type: 'communication',
        aggregate_id: commRequest.id,
        event_type: DOMAIN_EVENTS.SUBMITTED,
        payload: {
          id: commRequest.id,
          organization_id: organizationId,
          communication_reference: communicationReference,
          customer_id: customerId,
          recipient_name: recipientName,
          recipient_address: normalizedAddress,
          channel,
          communication_type: communicationType,
          status: commRequest.communication_status,
          provider_message_id: commRequest.provider_message_id
        }
      });
    } catch (err) {
      logger.error(`[CommunicationService] Provider dispatch error for ${commRequest.id}:`, err);
      await DeliveryService.recordAttempt(commRequest, {
        success: false,
        status: 'failed',
        errorMessage: err.message,
        errorCode: 'PROVIDER_EXCEPTION'
      }, options);
    }

    return commRequest;
  }

  static async getMessage(id, organizationId) {
    return RequestRepository.findById(id, organizationId);
  }

  static async listMessages(organizationId, filters, pagination) {
    return RequestRepository.list(organizationId, filters, pagination);
  }

  static async getDashboardMetrics(organizationId) {
    return RequestRepository.getDashboardMetrics(organizationId);
  }
}
