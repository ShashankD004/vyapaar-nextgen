import { describe, it, expect, beforeAll } from 'vitest';
import crypto from 'node:crypto';
import { runMigrations } from '../../src/config/migrate.js';
import { NotificationsService } from '../../src/services/notifications.service.js';
import { PreferencesService } from '../../src/services/preferences.service.js';
import { RecipientResolverService } from '../../src/services/recipient-resolver.service.js';

describe('Notifications Microservice — Unit & Preferences Tests (Module 14)', () => {
  const orgId = crypto.randomUUID();
  const userId = 'usr-kavya-101'; // Kavya Hegde

  beforeAll(async () => {
    await runMigrations();
  });

  describe('1. In-App Notification Lifecycle', () => {
    it('creates, queries, marks read, and archives notification', async () => {
      // 1. Create
      const created = await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: userId,
        category: 'billing',
        priority: 'normal',
        title: 'Invoice Issued: INV-2026-0089',
        body: 'Sales invoice for Demo Cauvery Components of ₹4,50,000 has been issued.',
        action_url: '/invoices/inv-cauvery-89',
        resource_type: 'invoice',
        resource_id: 'inv-cauvery-89'
      });

      expect(created).not.toBeNull();
      expect(created.status).toBe('unread');
      expect(created.recipient_id).toBe(userId);

      // 2. Fast unread count
      const { unreadCount } = await NotificationsService.getUnreadCount(orgId, userId);
      expect(unreadCount).toBeGreaterThanOrEqual(1);

      // 3. Query list
      const query = await NotificationsService.queryNotifications(orgId, userId, { status: 'unread' });
      expect(query.notifications.some((n) => n.id === created.id)).toBe(true);

      // 4. Mark read
      const readNotif = await NotificationsService.markAsRead(orgId, userId, created.id);
      expect(readNotif.status).toBe('read');
      expect(readNotif.read_at).not.toBeNull();

      // 5. Archive
      const archived = await NotificationsService.archiveNotification(orgId, userId, created.id);
      expect(archived.status).toBe('archived');
      expect(archived.archived_at).not.toBeNull();
    });

    it('marks all unread notifications as read', async () => {
      const tempUser = 'usr-raghavendra-201'; // Raghavendra Gowda
      await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: tempUser,
        category: 'payments',
        title: 'Payment Received',
        body: 'NEFT transfer from Demo Sahyadri Engineering received.'
      });
      await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: tempUser,
        category: 'collections',
        title: 'Promise Logged',
        body: 'Promise to pay logged for Demo Malnad Agro Traders.'
      });

      const { unreadCount: before } = await NotificationsService.getUnreadCount(orgId, tempUser);
      expect(before).toBe(2);

      const { updatedCount } = await NotificationsService.markAllAsRead(orgId, tempUser);
      expect(updatedCount).toBe(2);

      const { unreadCount: after } = await NotificationsService.getUnreadCount(orgId, tempUser);
      expect(after).toBe(0);
    });
  });

  describe('2. User Alert Delivery Preferences', () => {
    it('suppresses notification delivery if category is disabled by user', async () => {
      const userPrefs = 'usr-nandini-301'; // Nandini Shetty
      // Disable 'marketing' or 'communications' category
      await PreferencesService.updatePreferences(orgId, userPrefs, {
        enabled_categories: ['billing', 'payments'] // 'collections' not included
      });

      const notif = await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: userPrefs,
        category: 'collections',
        title: 'Collections Case Follow-up',
        body: 'Follow-up reminder for Demo Malnad Agro Traders'
      });

      // Delivery suppressed
      expect(notif).toBeNull();
    });

    it('suppresses notification if priority is below user minimum threshold', async () => {
      const userThreshold = 'usr-meghana-401'; // Meghana Bhat
      await PreferencesService.updatePreferences(orgId, userThreshold, {
        min_priority: 'high'
      });

      const lowNotif = await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: userThreshold,
        category: 'system',
        priority: 'low',
        title: 'Background Sync',
        body: 'System sync completed'
      });

      expect(lowNotif).toBeNull();

      const urgentNotif = await NotificationsService.createNotification({
        organization_id: orgId,
        recipient_id: userThreshold,
        category: 'security',
        priority: 'urgent',
        title: 'Security Alert',
        body: 'Unauthorized access attempt detected'
      });

      expect(urgentNotif).not.toBeNull();
      expect(urgentNotif.priority).toBe('urgent');
    });
  });

  describe('3. Recipient Resolution Engine', () => {
    it('resolves finance managers and accountants for invoice events', async () => {
      RecipientResolverService.registerTenantUser(orgId, {
        id: 'usr-kavya-101',
        name: 'Kavya Hegde',
        role: 'accountant'
      });
      RecipientResolverService.registerTenantUser(orgId, {
        id: 'usr-raghavendra-201',
        name: 'Raghavendra Gowda',
        role: 'finance_manager'
      });

      const recipients = await RecipientResolverService.resolveRecipients(orgId, 'invoice.issued.v1', {
        invoiceNumber: 'INV-2026-0042'
      });

      expect(recipients).toContain('usr-kavya-101');
      expect(recipients).toContain('usr-raghavendra-201');
    });
  });
});
