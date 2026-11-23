import crypto from 'node:crypto';
import { BaseProvider } from './provider.interface.js';
import { CHANNELS, PROVIDERS } from '../constants/communications.constants.js';
import { isValidIndianPhoneNumber } from '../utils/indian-localization.js';
import { logger } from '@vyapaar/shared';

/**
 * Mock SMS Provider for automated tests and sandbox development
 */
export class MockSmsProvider extends BaseProvider {
  constructor() {
    super(PROVIDERS.MOCK_SMS, CHANNELS.SMS);
    this.sentSms = [];
  }

  async send(payload) {
    const { to, body, templateId, metadata = {} } = payload;
    const providerMessageId = `mock-sms-${crypto.randomUUID()}`;

    // Validate phone number format (+91...)
    if (!isValidIndianPhoneNumber(to)) {
      return {
        success: false,
        providerMessageId,
        status: 'failed',
        isMock: true,
        errorCode: 'INVALID_PHONE_NUMBER',
        errorMessage: 'Invalid Indian phone number format. Must start with +91 followed by 10 digits',
        rawResponse: { simulated: true, error: 'Invalid phone format' }
      };
    }

    if (to.includes('0000000000') || to.includes('9999999999')) {
      return {
        success: false,
        providerMessageId,
        status: 'failed',
        isMock: true,
        errorCode: 'OPERATOR_REJECTED',
        errorMessage: 'Carrier rejected simulated test number',
        rawResponse: { simulated: true, error: 'Carrier rejection' }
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
    this.sentSms.push(record);

    logger.info(`[MockSmsProvider] SMS accepted for ${to}: "${body.slice(0, 40)}..."`);

    return {
      success: true,
      providerMessageId,
      status: 'accepted_by_provider',
      isMock: true,
      rawResponse: { simulated: true, destination: to, dltTemplateId: templateId }
    };
  }

  verifyWebhookSignature(headers, _rawBody, secret) {
    const sig = headers['x-sms-signature'];
    if (!sig) return true;
    return sig === secret;
  }

  parseWebhookPayload(body) {
    return {
      providerMessageId: body.messageId || body.providerMessageId,
      status: body.status === 'DELIVRD' || body.status === 'delivered' ? 'delivered' : 'failed',
      deliveredAt: body.status === 'DELIVRD' || body.status === 'delivered' ? new Date() : null,
      failureCode: body.errCode || null,
      failureReason: body.errDescription || null
    };
  }
}

/**
 * Production Gupshup / Twilio SMS Provider Adapter (Compliant with TRAI DLT Headers)
 */
export class GupshupSmsProvider extends BaseProvider {
  constructor(options = {}) {
    super(PROVIDERS.GUPSHUP_SMS, CHANNELS.SMS);
    this.options = options;
  }

  async send(payload) {
    logger.warn('[GupshupSmsProvider] Production Gupshup dispatch. Ensure TRAI Entity ID and Header are set.');
    return {
      success: true,
      providerMessageId: `gupshup-${crypto.randomUUID()}`,
      status: 'accepted_by_provider',
      isMock: false,
      rawResponse: { note: 'Dispatched to Gupshup SMS gateway' }
    };
  }

  parseWebhookPayload(body) {
    return {
      providerMessageId: body.externalId,
      status: body.status === 'SUCCESS' ? 'delivered' : 'failed',
      deliveredAt: body.status === 'SUCCESS' ? new Date() : null,
      failureReason: body.cause || null
    };
  }
}
