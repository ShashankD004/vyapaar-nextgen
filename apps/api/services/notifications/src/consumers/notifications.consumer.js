import crypto from 'node:crypto';
import { ProcessedEvent } from '../models/index.js';
import { getRabbitChannel } from '../config/messaging.js';
import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';
import { TenantStatusService } from '../services/tenant-status.service.js';
import { NotificationsService } from '../services/notifications.service.js';
import { RecipientResolverService } from '../services/recipient-resolver.service.js';

function formatEventNotification(routingKey, data) {
  switch (routingKey) {
    case 'invoice.issued.v1':
      return {
        category: 'billing',
        priority: 'normal',
        title: `Invoice Issued: ${data.invoiceNumber || data.id || 'INV-2026'}`,
        body: `Sales invoice ${data.invoiceNumber || ''} for ${data.customerName || 'customer'} of amount ₹${data.amount || '0'} has been finalized and issued.`,
        action_url: `/invoices/${data.invoiceId || data.id || ''}`,
        resource_type: 'invoice',
        resource_id: data.invoiceId || data.id
      };
    case 'credit_note.submitted.v1':
      return {
        category: 'billing',
        priority: 'high',
        title: 'Credit Note Approval Required',
        body: `A credit note for ${data.customer_name || 'customer'} (${data.total_amount || '0'}) is pending your approval.`,
        action_url: `/credit-notes/${data.id || ''}`,
        resource_type: 'credit_note',
        resource_id: data.id
      };
    case 'credit_note.approved.v1':
      return {
        category: 'billing',
        priority: 'normal',
        title: 'Credit Note Approved',
        body: `Credit note for ${data.customer_name || 'customer'} (${data.total_amount || '0'}) has been approved for issuance.`,
        action_url: `/credit-notes/${data.id || ''}`,
        resource_type: 'credit_note',
        resource_id: data.id
      };
    case 'credit_note.issued.v1':
      return {
        category: 'billing',
        priority: 'normal',
        title: `Credit Note Issued: ${data.credit_note_number || ''}`,
        body: `Credit note ${data.credit_note_number || ''} for ${data.customer_name || 'customer'} of ${data.currency || 'INR'} ${data.total_amount || '0'} has been issued.`,
        action_url: `/credit-notes/${data.id || ''}`,
        resource_type: 'credit_note',
        resource_id: data.id
      };
    case 'credit_note.applied.v1':
      return {
        category: 'billing',
        priority: 'normal',
        title: `Credit Note Applied: ${data.credit_note_number || ''}`,
        body: `Credit note ${data.credit_note_number || ''} (${data.amount || '0'}) was applied against invoice balance.`,
        action_url: `/credit-notes/${data.credit_note_id || data.id || ''}`,
        resource_type: 'credit_note',
        resource_id: data.credit_note_id || data.id
      };
    case 'export.completed.v1':
      return {
        category: 'exports',
        priority: 'normal',
        title: `Export Ready: ${data.export_name || data.export_type || 'Dataset'}`,
        body: `Your ${String(data.format || 'CSV').toUpperCase()} export (${data.record_count ?? 0} records) is ready for download.`,
        action_url: `/exports/${data.id || ''}`,
        resource_type: 'export_job',
        resource_id: data.id
      };
    case 'export.failed.v1':
      return {
        category: 'exports',
        priority: 'high',
        title: `Export Failed: ${data.export_type || 'Dataset'}`,
        body: `Your export job failed (${data.failure_code || 'EXPORT_FAILED'}). Please review filters or permissions.`,
        action_url: `/exports/${data.id || ''}`,
        resource_type: 'export_job',
        resource_id: data.id
      };
    case 'report.schedule_executed.v1':
      return {
        category: 'reporting',
        priority: 'normal',
        title: `Scheduled Report Ready: ${data.report_code || 'Report'}`,
        body: `Scheduled report ${data.report_code || ''} completed and is ready for review.`,
        action_url: `/reports`,
        resource_type: 'report_execution',
        resource_id: data.execution_id || data.id
      };
    case 'workflow.task_assigned.v1':
      return {
        category: 'workflow',
        priority: 'high',
        title: `Approval Required: ${data.stepName || 'Workflow Task'}`,
        body: `A workflow task (${data.stepName || 'Approval'}) requires your review.`,
        action_url: `/workflows`,
        resource_type: 'workflow_task',
        resource_id: data.taskId || data.instanceId
      };
    case 'workflow.task_escalated.v1':
      return {
        category: 'workflow',
        priority: 'urgent',
        title: `SLA Escalation: ${data.stepName || 'Workflow Task'}`,
        body: `Workflow task exceeded its SLA deadline and was escalated to ${data.escalateToRole || 'manager'}.`,
        action_url: `/workflows`,
        resource_type: 'workflow_task',
        resource_id: data.taskId || data.instanceId
      };
    case 'workflow.instance_completed.v1':
      return {
        category: 'workflow',
        priority: 'normal',
        title: `Workflow Completed: ${data.definitionCode || 'Workflow'}`,
        body: `Workflow for ${data.entityType || 'entity'} (${data.entityId || ''}) completed successfully.`,
        action_url: `/workflows`,
        resource_type: 'workflow_instance',
        resource_id: data.instanceId
      };
    case 'file.quarantined.v1':
      return {
        category: 'file_storage',
        priority: 'urgent',
        title: 'File Quarantined by Security Scanner',
        body: `Uploaded file (${data.fileId || ''}) was quarantined (${data.scanStatus || 'quarantined'}).`,
        action_url: `/files`,
        resource_type: 'file',
        resource_id: data.fileId
      };
    case 'file.available.v1':
      return {
        category: 'file_storage',
        priority: 'normal',
        title: 'File Validated & Available',
        body: `File (${data.fileId || ''}) passed validation and is ready for secure download.`,
        action_url: `/files`,
        resource_type: 'file',
        resource_id: data.fileId
      };
    case 'subscription.activated.v1':
      return {
        category: 'subscriptions',
        priority: 'normal',
        title: `Subscription Active: ${data.planCode || 'Plan'}`,
        body: `Your organization subscription is now active on the ${data.planCode || ''} plan.`,
        action_url: `/subscriptions`,
        resource_type: 'subscription',
        resource_id: data.subscriptionId
      };
    case 'subscription.payment.failed.v1':
      return {
        category: 'subscriptions',
        priority: 'urgent',
        title: 'Subscription Payment Failed',
        body: `Subscription renewal failed (${data.reason || 'payment declined'}). Please update billing details.`,
        action_url: `/subscriptions`,
        resource_type: 'subscription',
        resource_id: data.subscriptionId
      };
    case 'platform.organization.suspended.v1':
      return {
        category: 'platform_admin',
        priority: 'urgent',
        title: 'Organization Suspended by Platform Governance',
        body: `Organization suspended: ${data.reason || 'Administrative review'}.`,
        action_url: `/platform-admin/organizations`,
        resource_type: 'organization',
        resource_id: data.organizationId
      };
    case 'platform.break_glass.approved.v1':
      return {
        category: 'platform_admin',
        priority: 'high',
        title: 'Break-Glass Support Access Approved',
        body: `Scoped emergency support access (${data.requestId || ''}) was approved.`,
        action_url: `/platform-admin/security`,
        resource_type: 'platform_break_glass',
        resource_id: data.requestId
      };
    case 'payment.allocated.v1':
      return {
        category: 'payments',
        priority: 'normal',
        title: `Payment Allocated: ₹${data.allocatedAmount || data.amount || '0'}`,
        body: `Payment ${data.paymentReference || ''} has been successfully allocated against invoice ${data.invoiceNumber || ''}.`,
        action_url: `/payments/${data.paymentId || data.id || ''}`,
        resource_type: 'payment',
        resource_id: data.paymentId || data.id
      };
    case 'reconciliation.exception_created.v1':
      return {
        category: 'reconciliation',
        priority: 'high',
        title: 'Reconciliation Discrepancy Exception',
        body: `Discrepancy detected during statement matching: ${data.reason || 'Unmatched bank line'}. Action required.`,
        action_url: `/reconciliation`,
        resource_type: 'reconciliation_exception',
        resource_id: data.exceptionId || data.id
      };
    case 'collection_promise.broken.v1':
      return {
        category: 'collections',
        priority: 'high',
        title: 'Promise to Pay Broken',
        body: `Customer ${data.customerName || 'debtor'} failed to fulfill promise of ₹${data.amount || '0'} due on ${data.promiseDate || 'scheduled date'}.`,
        action_url: `/collections/${data.caseId || ''}`,
        resource_type: 'collection_case',
        resource_id: data.caseId || data.id
      };
    case 'collection_case.assigned.v1':
      return {
        category: 'collections',
        priority: 'normal',
        title: 'Collection Case Assigned',
        body: `Collection case ${data.caseNumber || ''} for ${data.customerName || 'customer'} has been assigned to you.`,
        action_url: `/collections/${data.caseId || data.id || ''}`,
        resource_type: 'collection_case',
        resource_id: data.caseId || data.id
      };
    default:
      return {
        category: 'system',
        priority: 'low',
        title: `System Alert: ${routingKey}`,
        body: `A system event ${routingKey} occurred.`,
        action_url: null,
        resource_type: 'entity',
        resource_id: data.id || null
      };
  }
}

export async function handleInboundEvent(content, routingKey = 'system.event') {
  const eventId = content.id || crypto.randomUUID();

  // Deduplication check
  const alreadyProcessed = await ProcessedEvent.findOne({
    where: { event_id: String(eventId) }
  });
  if (alreadyProcessed) {
    return false;
  }

  const data = content.data || content.payload || {};
  const orgId = data.organizationId || data.organization_id || content.organizationId || content.organization_id;

  // Handle tenant suspension
  if (routingKey === 'organization.suspended.v1' && orgId) {
    await TenantStatusService.setSuspended(orgId, true);
  } else if (routingKey === 'organization.reactivated.v1' && orgId) {
    await TenantStatusService.setSuspended(orgId, false);
  }

  if (orgId) {
    const recipients = await RecipientResolverService.resolveRecipients(orgId, routingKey, data);
    const template = formatEventNotification(routingKey, data);

    for (const recipientId of recipients) {
      await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: recipientId,
        category: template.category,
        priority: template.priority,
        title: template.title,
        body: template.body,
        action_url: template.action_url,
        resource_type: template.resource_type,
        resource_id: template.resource_id,
        data,
        source_event_id: eventId
      });
    }
  }

  await ProcessedEvent.create({
    id: crypto.randomUUID(),
    event_id: String(eventId),
    handler_name: 'notifications-consumer',
    processed_at: new Date()
  });

  return true;
}

export async function startNotificationsConsumer() {
  const channel = await getRabbitChannel();
  if (!channel) {
    logger.warn('[Notifications Consumer] Skipping consumer setup (RabbitMQ not connected).');
    return null;
  }

  const queue = config.rabbitmq.queue;
  await channel.assertQueue(queue, {
    durable: true
  });

  const routingKeys = [
    'invoice.issued.v1',
    'payment.allocated.v1',
    'reconciliation.exception_created.v1',
    'collection_case.assigned.v1',
    'collection_promise.broken.v1',
    'organization.suspended.v1',
    'organization.reactivated.v1'
  ];

  for (const rk of routingKeys) {
    await channel.bindQueue(queue, config.rabbitmq.exchange, rk);
  }

  await channel.consume(queue, async (msg) => {
    if (!msg) return;

    try {
      const content = JSON.parse(msg.content.toString());
      const routingKey = msg.fields.routingKey;
      await handleInboundEvent(content, routingKey);
      channel.ack(msg);
    } catch (err) {
      logger.error(`[Notifications Consumer] Error processing event: ${err.message}`);
      channel.ack(msg);
    }
  });

  logger.info('[Notifications Consumer] Notifications consumer subscribed to topic exchange.');
  return channel;
}
