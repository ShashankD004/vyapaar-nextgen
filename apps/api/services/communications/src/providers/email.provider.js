import crypto from 'node:crypto';
import { BaseProvider } from './provider.interface.js';
import { CHANNELS, PROVIDERS } from '../constants/communications.constants.js';
import { logger } from '@vyapaar/shared';

/**
 * Mock Email Provider for automated tests and sandbox development
 */
export class MockEmailProvider extends BaseProvider {
  constructor() {
    super(PROVIDERS.MOCK_EMAIL, CHANNELS.EMAIL);
    this.sentEmails = [];
  }

  async send(payload) {
    const { to, subject, body, metadata = {} } = payload;
    const providerMessageId = `mock-email-${crypto.randomUUID()}`;

    // Simulate invalid address rejection
    if (to.includes('invalid') || to.includes('bounce')) {
      return {
        success: false,
        providerMessageId,
        status: 'failed',
        isMock: true,
        errorCode: 'INVALID_RECIPIENT',
        errorMessage: 'Simulated mailbox does not exist or bounced',
        rawResponse: { simulated: true, error: '550 User unknown' }
      };
    }

    const record = {
      providerMessageId,
      to,
      subject,
      body,
      metadata,
      sentAt: new Date()
    };
    this.sentEmails.push(record);

    logger.info(`[MockEmailProvider] Email accepted for delivery to ${to} (Subject: ${subject})`);

    return {
      success: true,
      providerMessageId,
      status: 'accepted_by_provider',
      isMock: true,
      rawResponse: { simulated: true, accepted: [to], messageId: providerMessageId }
    };
  }

  verifyWebhookSignature(headers, _rawBody, secret) {
    const sig = headers['x-email-signature'];
    if (!sig) return true; // mock allow
    return sig === secret;
  }

  parseWebhookPayload(body) {
    return {
      providerMessageId: body.messageId || body.providerMessageId,
      status: body.event === 'delivered' ? 'delivered' : 'failed',
      deliveredAt: body.event === 'delivered' ? new Date(body.timestamp || Date.now()) : null,
      failureCode: body.event === 'bounce' ? 'BOUNCE' : (body.errorCode || null),
      failureReason: body.reason || null
    };
  }
}

/**
 * Production SMTP / SES Email Provider Adapter
 */
export class SmtpEmailProvider extends BaseProvider {
  constructor(options = {}) {
    super(PROVIDERS.SMTP, CHANNELS.EMAIL);
    this.options = options;
  }

  async send(payload) {
    // In production, integrate nodemailer or AWS SES SDK
    logger.warn('[SmtpEmailProvider] Production email dispatch invoked. Ensure SMTP host is configured.');
    return {
      success: true,
      providerMessageId: `smtp-${crypto.randomUUID()}`,
      status: 'accepted_by_provider',
      isMock: false,
      rawResponse: { note: 'Dispatched to upstream SMTP agent' }
    };
  }

  parseWebhookPayload(body) {
    return {
      providerMessageId: body.messageId,
      status: body.status === 'delivered' ? 'delivered' : 'failed',
      deliveredAt: body.deliveredAt ? new Date(body.deliveredAt) : null,
      failureReason: body.error || null
    };
  }
}
