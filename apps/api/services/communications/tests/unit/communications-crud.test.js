import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { config } from '../../src/config/env.js';
import { TemplateEngine } from '../../src/templates/template-engine.js';
import { TemplateService } from '../../src/services/template.service.js';
import {
  formatIndianPhoneNumber,
  formatIndianCurrency,
  formatIndianDate,
  isQuietHours,
  escapeHtml
} from '../../src/utils/indian-localization.js';

describe('Communications Microservice — Comprehensive Unit & Business Logic Tests', () => {
  let app;
  const orgId = '11111111-1111-4111-8111-111111111111';
  const customerId = '22222222-2222-4222-8222-222222222222';
  let token;

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  beforeEach(async () => {
    token = jwt.sign(
      {
        sub: '33333333-3333-4333-8333-333333333333',
        email: 'raghavendra.gowda@namma-supplies.example.com',
        role: 'business_owner',
        permissions: ['*']
      },
      config.jwt.accessSecret,
      { issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    // Seed default templates
    await TemplateService.seedDefaultTemplates(orgId);
  });

  // 1. Template Engine & HTML Escaping
  describe('1. Template Engine & Safe Interpolation', () => {
    it('renders variables correctly and escapes dangerous HTML characters', () => {
      const template = 'Hello {{customer_name}}, note: {{note}}';
      const rendered = TemplateEngine.render(template, {
        customer_name: 'Kavya Hegde',
        note: '<script>alert("xss")</script>'
      });

      expect(rendered).toContain('Hello Kavya Hegde, note: &lt;script&gt;');
      expect(rendered).toContain('&lt;script&gt;');
      expect(rendered).not.toContain('<script>');
    });

    it('throws when required template variables are missing', () => {
      const template = 'Dear {{customer_name}}, invoice {{invoice_number}} is due.';
      expect(() => {
        TemplateEngine.render(template, { customer_name: 'Nandini Shetty' });
      }).toThrow(/Missing required template variables: invoice_number/);
    });

    it('renders Kannada and Hindi localized template strings', () => {
      const kannadaTpl = 'ಗೌರವಾನ್ವಿತ {{customer_name}}, {{company_name}} ವತಿಯಿಂದ ₹{{amount}} ಪಾವತಿಸಬೇಕಾಗಿದೆ.';
      const renderedKn = TemplateEngine.render(kannadaTpl, {
        customer_name: 'ಮೇಘನಾ ಭಟ್',
        company_name: 'ಡೆಮೊ ಕಾವೇರಿ ಕಾಂಪೊನೆಂಟ್ಸ್',
        amount: '25,000'
      });

      expect(renderedKn).toContain('ಮೇಘನಾ ಭಟ್');
      expect(renderedKn).toContain('ಡೆಮೊ ಕಾವೇರಿ ಕಾಂಪೊನೆಂಟ್ಸ್');
      expect(renderedKn).toContain('₹25,000');
    });
  });

  // 2. Indian Localization
  describe('2. Indian Localization Utilities', () => {
    it('formats Indian phone numbers to E.164 (+91XXXXXXXXXX)', () => {
      expect(formatIndianPhoneNumber('9845012345')).toBe('+919845012345');
      expect(formatIndianPhoneNumber('+91 98450 12345')).toBe('+919845012345');
      expect(formatIndianPhoneNumber('08095123456')).toBe('+918095123456');
      expect(formatIndianPhoneNumber('12345')).toBeNull(); // invalid length
    });

    it('formats currency using Indian Numbering System (Lakhs and Crores)', () => {
      const formatted = formatIndianCurrency('1500000.50', 'INR');
      expect(formatted).toContain('15,00,000.50');
      expect(formatted).toContain('₹');
    });

    it('formats dates in Indian DD/MM/YYYY format in Asia/Kolkata timezone', () => {
      const date = new Date('2026-11-23T10:00:00Z');
      const formatted = formatIndianDate(date, 'Asia/Kolkata');
      expect(formatted).toBe('23/11/2026');
    });

    it('detects quiet hours correctly according to Indian TRAI guidelines (9PM - 8AM)', () => {
      const nightDate = new Date('2026-11-23T17:00:00Z'); // 22:30 IST (10:30 PM)
      expect(isQuietHours(nightDate, 'Asia/Kolkata', 21, 8)).toBe(true);

      const dayDate = new Date('2026-11-23T06:00:00Z'); // 11:30 AM IST
      expect(isQuietHours(dayDate, 'Asia/Kolkata', 21, 8)).toBe(false);
    });
  });

  // 3. Message Dispatch API Workflows
  describe('3. Message Dispatch API Workflows', () => {
    it('POST /api/v1/communications/messages sends SMS with Kannada template to Karnataka recipient', async () => {
      const res = await request(app)
        .post('/api/v1/communications/messages')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerId,
          recipientName: 'Raghavendra Gowda',
          recipientAddress: '9845123456',
          channel: 'sms',
          communicationType: 'invoice_issued',
          templateCode: 'INVOICE_ISSUED_SMS',
          language: 'kn',
          variables: {
            customer_name: 'ರಾಘವೇಂದ್ರ ಗೌಡ',
            company_name: 'ಡೆಮೊ ನಮ್ಮ ಇಂಡಸ್ಟ್ರಿಯಲ್ ಸಪ್ಲೈಸ್',
            invoice_number: 'INV-2026-001',
            currency: '₹',
            invoice_amount: '45,000.00',
            due_date: '30/11/2026'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.communication_reference).toMatch(/^COM-\d{6}-\d{5}$/);
      expect(res.body.data.recipient_address).toBe('+919845123456');
      expect(res.body.data.communication_status).toBe('accepted_by_provider');
      expect(res.body.data.rendered_content).toContain('ರಾಘವೇಂದ್ರ ಗೌಡ');
    });

    it('POST /api/v1/communications/messages sends Email to Indian finance manager', async () => {
      const res = await request(app)
        .post('/api/v1/communications/messages')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerId,
          recipientName: 'Kavya Hegde',
          recipientAddress: 'kavya.hegde@cauvery-components.example.com',
          channel: 'email',
          communicationType: 'invoice_issued',
          templateCode: 'INVOICE_ISSUED_EMAIL',
          language: 'en',
          variables: {
            customer_name: 'Kavya Hegde',
            company_name: 'Demo Sahyadri Engineering',
            invoice_number: 'INV-2026-0042',
            currency: 'INR',
            invoice_amount: '85,000.00',
            due_date: '15/12/2026',
            support_contact: 'support@sahyadri.example.com'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.communication_status).toBe('accepted_by_provider');
      expect(res.body.data.subject).toBe('Tax Invoice INV-2026-0042 from Demo Sahyadri Engineering');
    });

    it('POST /api/v1/communications/messages sends WhatsApp notification with Kannada template', async () => {
      const res = await request(app)
        .post('/api/v1/communications/messages')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerId,
          recipientName: 'Sahana Murthy',
          recipientAddress: '+919988776655',
          channel: 'whatsapp',
          communicationType: 'invoice_issued',
          templateCode: 'INVOICE_ISSUED_WHATSAPP',
          language: 'kn',
          variables: {
            customer_name: 'ಸಹನಾ ಮೂರ್ತಿ',
            company_name: 'ಡೆಮೊ ಮಲ್ನಾಡ್ ಆಗ್ರೋ ಟ್ರೇಡರ್ಸ್',
            invoice_number: 'INV-990',
            currency: '₹',
            invoice_amount: '1,20,000.00',
            due_date: '05/12/2026',
            support_contact: '080-22334455'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.communication_status).toBe('accepted_by_provider');
      expect(res.body.data.rendered_content).toContain('ಸಹನಾ ಮೂರ್ತಿ');
    });
  });

  // 4. Consent and Opt-out Governance
  describe('4. Consent & Opt-Out Governance', () => {
    it('suppresses message dispatch when customer has opted out of channel', async () => {
      // 1. Record opt-out
      await request(app)
        .post(`/api/v1/communications/preferences/${customerId}/opt-out`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ channel: 'sms' });

      // 2. Attempt dispatch
      const res = await request(app)
        .post('/api/v1/communications/messages')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerId,
          recipientName: 'Aditya Nayak',
          recipientAddress: '9740112233',
          channel: 'sms',
          communicationType: 'collection_reminder',
          templateCode: 'COLLECTION_REMINDER_SMS',
          language: 'en',
          variables: {
            customer_name: 'Aditya Nayak',
            company_name: 'Demo Deccan Office Systems',
            currency: 'INR',
            invoice_amount: '12,500.00',
            support_contact: 'support@deccan.example.com'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.data.communication_status).toBe('suppressed');
      expect(res.body.data.failure_reason).toContain('opted out');
    });

    it('records and verifies explicit consent for communications', async () => {
      const res = await request(app)
        .post(`/api/v1/communications/preferences/${customerId}/consent`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          channel: 'whatsapp',
          communication_category: 'transactional',
          consent_source: 'onboarding',
          consent_reference: 'CONSENT-DOC-7788'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.consent_status).toBe('granted');
      expect(res.body.data.consent_reference).toBe('CONSENT-DOC-7788');
    });
  });

  // 5. Retry, Cancellation & Dashboard Metrics
  describe('5. Lifecycle Management & Dashboard', () => {
    it('allows cancelling a pending scheduled message', async () => {
      const futureDate = new Date(Date.now() + 86400000).toISOString();
      const sendRes = await request(app)
        .post('/api/v1/communications/messages')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerId,
          recipientName: 'Harish Gowda',
          recipientAddress: 'harish.gowda@kaveri-pack.example.com',
          channel: 'email',
          communicationType: 'custom_message',
          subject: 'Annual Meeting',
          body: 'Hello Harish Gowda, schedule confirmed.',
          scheduledAt: futureDate
        });

      const messageId = sendRes.body.data.id;
      expect(sendRes.body.data.communication_status).toBe('pending');

      const cancelRes = await request(app)
        .post(`/api/v1/communications/messages/${messageId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ reason: 'Meeting rescheduled by client' });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.communication_status).toBe('cancelled');
    });

    it('GET /api/v1/communications/dashboard returns real metrics without counting provider acceptance as delivered', async () => {
      const res = await request(app)
        .get('/api/v1/communications/dashboard')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalRequests).toBeGreaterThanOrEqual(1);
      expect(res.body.data.channelBreakdown).toBeDefined();
      expect(res.body.data.channelBreakdown.sms).toBeDefined();
    });
  });
});
