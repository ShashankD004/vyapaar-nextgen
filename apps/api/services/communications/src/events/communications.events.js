import { createEventEnvelope } from '@vyapaar/shared';
import { DOMAIN_EVENTS } from '../constants/communications.constants.js';

export function createCommunicationRequestedEvent(request) {
  return createEventEnvelope({
    source: '/services/communications-service',
    type: DOMAIN_EVENTS.REQUESTED,
    correlationId: request.correlation_id,
    metadata: {
      aggregateType: 'communication',
      aggregateId: request.id
    },
    data: {
      id: request.id,
      organization_id: request.organization_id,
      communication_reference: request.communication_reference,
      customer_id: request.customer_id,
      channel: request.channel,
      communication_type: request.communication_type,
      recipient_address: request.recipient_address
    }
  });
}

export function createCommunicationSubmittedEvent(request) {
  return createEventEnvelope({
    source: '/services/communications-service',
    type: DOMAIN_EVENTS.SUBMITTED,
    correlationId: request.correlation_id,
    metadata: {
      aggregateType: 'communication',
      aggregateId: request.id
    },
    data: {
      id: request.id,
      organization_id: request.organization_id,
      communication_reference: request.communication_reference,
      customer_id: request.customer_id,
      channel: request.channel,
      provider_message_id: request.provider_message_id
    }
  });
}

export function createCommunicationDeliveredEvent(request) {
  return createEventEnvelope({
    source: '/services/communications-service',
    type: DOMAIN_EVENTS.DELIVERED,
    correlationId: request.correlation_id,
    metadata: {
      aggregateType: 'communication',
      aggregateId: request.id
    },
    data: {
      id: request.id,
      organization_id: request.organization_id,
      communication_reference: request.communication_reference,
      channel: request.channel,
      delivered_at: request.delivered_at
    }
  });
}

export function createCommunicationFailedEvent(request) {
  return createEventEnvelope({
    source: '/services/communications-service',
    type: DOMAIN_EVENTS.FAILED,
    correlationId: request.correlation_id,
    metadata: {
      aggregateType: 'communication',
      aggregateId: request.id
    },
    data: {
      id: request.id,
      organization_id: request.organization_id,
      communication_reference: request.communication_reference,
      channel: request.channel,
      failure_reason: request.failure_reason
    }
  });
}
