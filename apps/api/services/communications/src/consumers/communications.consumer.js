import { ProcessedEvent } from '../models/ProcessedEvent.js';
import { CommunicationService } from '../services/communication.service.js';
import { TenantStatusService } from '../services/tenant-status.service.js';
import { CHANNELS, COMMUNICATION_TYPES } from '../constants/communications.constants.js';
import { logger } from '@vyapaar/shared';

export class CommunicationsConsumer {
  static async handleInboundEvent(eventEnvelope) {
    if (!eventEnvelope || !eventEnvelope.id) return false;

    // Idempotency: skip if event has already been processed
    const alreadyProcessed = await ProcessedEvent.findByPk(eventEnvelope.id);
    if (alreadyProcessed) {
      return true;
    }

    const eventType = eventEnvelope.type || '';
    const data = eventEnvelope.data || {};
    const orgId = data.organization_id || data.organizationId;

    try {
      switch (eventType) {
        case 'vyapaar.organization.suspended': {
          await TenantStatusService.setSuspended(data.id || data.organizationId);
          break;
        }

        case 'vyapaar.organization.reactivated': {
          await TenantStatusService.reactivate(data.id || data.organizationId);
          break;
        }

        case 'vyapaar.invoice.issued': {
          if (orgId && data.customer_id) {
            // Workflow A: Invoice issued notification
            const recipientPhone = data.customer_phone || data.billing_phone;
            const recipientEmail = data.customer_email || data.billing_email;

            if (recipientPhone) {
              await CommunicationService.sendCommunication(orgId, {
                customerId: data.customer_id,
                recipientName: data.customer_name || 'Customer',
                recipientAddress: recipientPhone,
                channel: CHANNELS.SMS,
                communicationType: COMMUNICATION_TYPES.INVOICE_ISSUED,
                templateCode: 'INVOICE_ISSUED_SMS',
                language: data.preferred_language || 'en',
                variables: {
                  customer_name: data.customer_name || 'Customer',
                  company_name: data.organization_name || 'Vyapaar Merchant',
                  invoice_number: data.invoice_number || 'INV-001',
                  currency: data.currency || 'INR',
                  invoice_amount: String(data.grand_total || data.balance_due || '0.00'),
                  due_date: data.due_date || 'immediate'
                },
                contentReference: { invoiceId: data.id },
                correlationId: eventEnvelope.correlationId
              });
            } else if (recipientEmail) {
              await CommunicationService.sendCommunication(orgId, {
                customerId: data.customer_id,
                recipientName: data.customer_name || 'Customer',
                recipientAddress: recipientEmail,
                channel: CHANNELS.EMAIL,
                communicationType: COMMUNICATION_TYPES.INVOICE_ISSUED,
                templateCode: 'INVOICE_ISSUED_EMAIL',
                language: data.preferred_language || 'en',
                variables: {
                  customer_name: data.customer_name || 'Customer',
                  company_name: data.organization_name || 'Vyapaar Merchant',
                  invoice_number: data.invoice_number || 'INV-001',
                  currency: data.currency || 'INR',
                  invoice_amount: String(data.grand_total || data.balance_due || '0.00'),
                  due_date: data.due_date || 'immediate',
                  support_contact: 'support@vyapaar.example.com'
                },
                contentReference: { invoiceId: data.id },
                correlationId: eventEnvelope.correlationId
              });
            }
          }
          break;
        }

        case 'vyapaar.payment.allocated':
        case 'vyapaar.payment.created': {
          if (orgId && data.customer_id) {
            // Workflow B: Payment confirmation
            const phone = data.customer_phone || data.payer_phone;
            if (phone) {
              await CommunicationService.sendCommunication(orgId, {
                customerId: data.customer_id,
                recipientName: data.customer_name || 'Customer',
                recipientAddress: phone,
                channel: CHANNELS.SMS,
                communicationType: COMMUNICATION_TYPES.PAYMENT_CONFIRMATION,
                templateCode: 'PAYMENT_CONFIRMATION_SMS',
                variables: {
                  customer_name: data.customer_name || 'Customer',
                  company_name: data.organization_name || 'Vyapaar Merchant',
                  payment_reference: data.payment_reference || 'PAY-REF',
                  currency: data.currency || 'INR',
                  payment_amount: String(data.amount || data.allocated_amount || '0.00')
                },
                contentReference: { paymentId: data.payment_id || data.id },
                correlationId: eventEnvelope.correlationId
              });
            }
          }
          break;
        }

        default:
          break;
      }

      await ProcessedEvent.create({
        event_id: eventEnvelope.id,
        event_type: eventType,
        processed_at: new Date()
      });

      return true;
    } catch (err) {
      logger.error(`[CommunicationsConsumer] Error handling event ${eventEnvelope.id}:`, err);
      return false;
    }
  }
}
