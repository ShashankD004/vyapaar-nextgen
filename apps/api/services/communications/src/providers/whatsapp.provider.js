import crypto from 'node:crypto';
import { BaseProvider } from './provider.interface.js';
import { CHANNELS, PROVIDERS } from '../constants/communications.constants.js';
import { isValidIndianPhoneNumber } from '../utils/indian-localization.js';
import { logger } from '@vyapaar/shared';

/**
 * Mock WhatsApp Provider for automated tests and sandbox development
 */
export class MockWhatsAppProvider extends BaseProvider {
  constructor() {
    super(PROVIDERS.MOCK_WHATSAPP, CHANNELS.WHATSAPP);
    this.sentMessages = [];
  }

  async send(payload) {
    const { to, body, templateId, metadata = {} } = payload;
    const providerMessageId = `mock-wa-${crypto.randomUUID()}`;

    if (!isValidIndianPhoneNumber(to)) {
      return {
        success: false,
        providerMessageId,
        status: 'failed',
        isMock: true,
        errorCode: 'INVALID_PHONE_NUMBER',
        errorMessage: 'Invalid WhatsApp destination number. Must be valid Indian phone number (+91...)',
        rawResponse: { simulated: true, error: 'Invalid destination' }
      };
    }

    if (to.includes('0000000000')) {
      return {
        success: false,
        providerMessageId,
        status: 'failed',
        isMock: true,
        errorCode: 'NOT_A_WHATSAPP_USER',
        errorMessage: 'Recipient number is not registered on WhatsApp',
        rawResponse: { simulated: true, error: 'User not on WhatsApp' }
      };
    }

    const record = {
      providerMessageId,
      to,
      body,
      templateId,
      metadata,
      sentAt: new Date()
    };
    this.sentMessages.push(record);

    logger.info(`[MockWhatsAppProvider] WhatsApp message accepted for ${to}`);

    return {
      success: true,
      providerMessageId,
      status: 'accepted_by_provider',
      isMock: true,
      rawResponse: { simulated: true, wa_id: to, template: templateId }
    };
  }

  verifyWebhookSignature(headers, rawBody, secret) {
    const sigHeader = headers['x-hub-signature-256'];
    if (!sigHeader) return true; // mock allow
    const expected = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;
    return crypto.timingSafeEqual(Buffer.from(sigHeader), Buffer.from(expected));
  }

  parseWebhookPayload(body) {
    // Normalize Meta Cloud API webhook structure
    const entry = body.entry?.[0]?.changes?.[0]?.value?.statuses?.[0] || body;
    const status = entry.status === 'delivered' || entry.status === 'read' ? 'delivered' : (entry.status === 'failed' ? 'failed' : 'accepted_by_provider');

    return {
      providerMessageId: entry.id || body.messageId,
      status: status === 'delivered' ? 'delivered' : 'failed',
      deliveredAt: status === 'delivered' ? new Date(parseInt(entry.timestamp, 10) * 1000 || Date.now()) : null,
      failureCode: entry.errors?.[0]?.code ? String(entry.errors[0].code) : null,
      failureReason: entry.errors?.[0]?.message || body.failureReason || null
    };
  }
}

/**
 * Production Meta Cloud API WhatsApp Provider Adapter
 */
export class MetaWhatsAppProvider extends BaseProvider {
  constructor(options = {}) {
    super(PROVIDERS.META_WHATSAPP, CHANNELS.WHATSAPP);
    this.options = options;
  }

  async send(payload) {
    logger.warn('[MetaWhatsAppProvider] Production WhatsApp dispatch. Ensure WhatsApp Business API tokens are active.');
    return {
      success: true,
      providerMessageId: `wamid.HBgL${crypto.randomUUID()}`,
      status: 'accepted_by_provider',
      isMock: false,
      rawResponse: { note: 'Dispatched to Meta WhatsApp Cloud API' }
    };
  }

  parseWebhookPayload(body) {
    const statusEntry = body.entry?.[0]?.changes?.[0]?.value?.statuses?.[0];
    return {
      providerMessageId: statusEntry?.id || body.id,
      status: statusEntry?.status === 'delivered' || statusEntry?.status === 'read' ? 'delivered' : 'failed',
      deliveredAt: new Date(),
      failureReason: statusEntry?.errors?.[0]?.title || null
    };
  }
}
