import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { NotificationBell } from '../NotificationBell.jsx';
import { NotificationList } from '../NotificationList.jsx';
import { NotificationPreferencesModal } from '../NotificationPreferencesModal.jsx';
import { NotificationsPage } from '../NotificationsPage.jsx';

const SAMPLE_NOTIFICATIONS = [
  {
    id: 'notif-ka-001',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-kavya-101',
    title: 'Urgent: Invoice Overdue — Demo Cauvery Components',
    message: 'Invoice INV-2026-0089 (₹4,50,000) issued by Kavya Hegde is now 15 days overdue.',
    category: 'billing',
    priority: 'URGENT',
    status: 'UNREAD',
    action_url: '/invoices',
    created_at: '2026-11-23T10:00:00.000Z'
  },
  {
    id: 'notif-ka-002',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-raghavendra-201',
    title: 'Payment Received — Demo Sahyadri Engineering',
    message: 'NEFT credit ₹2,10,000 confirmed from Raghavendra Gowda for invoice INV-2026-0042.',
    category: 'payments',
    priority: 'NORMAL',
    status: 'UNREAD',
    action_url: '/payments',
    created_at: '2026-11-23T09:30:00.000Z'
  },
  {
    id: 'notif-ka-003',
    organization_id: 'org-karnataka-001',
    recipient_id: 'usr-nandini-301',
    title: 'Promise to Pay Committed — Demo Malnad Agro Traders',
    message: 'Nandini Shetty recorded a verified promise to pay ₹1,20,000 by 2026-11-30.',
    category: 'collections',
    priority: 'HIGH',
    status: 'READ',
    action_url: '/collections',
    created_at: '2026-11-23T08:00:00.000Z'
  }
];

describe('Module 14 Notifications Web UI Components', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('1. NotificationBell renders bell icon and displays unread badge counter', () => {
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    const bellBtn = screen.getByTestId('notification-bell-btn');
    expect(bellBtn).toBeInTheDocument();

    const badge = screen.getByTestId('unread-count-badge');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('3');
  });

  it('2. NotificationBell toggles dropdown on click with quick alerts and mark all read', async () => {
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    const bellBtn = screen.getByTestId('notification-bell-btn');
    fireEvent.click(bellBtn);

    const dropdown = screen.getByTestId('notifications-dropdown');
    expect(dropdown).toBeInTheDocument();
    expect(screen.getByText('Notifications')).toBeInTheDocument();
    expect(screen.getByText('Mark all read')).toBeInTheDocument();
    expect(screen.getByText('Urgent: Invoice Overdue')).toBeInTheDocument();

    // Mark all read button
    const markAllBtn = screen.getByTestId('mark-all-read-btn');
    fireEvent.click(markAllBtn);
    expect(await screen.findByText(/You're all caught up!/i)).toBeInTheDocument();
  });

  it('3. NotificationList renders notification cards, badges, and triggers callbacks', () => {
    const handleMarkRead = vi.fn();
    const handleArchive = vi.fn();

    render(
      <MemoryRouter>
        <NotificationList
          notifications={SAMPLE_NOTIFICATIONS}
          activeTab="all"
          activeCategory="all"
          onMarkRead={handleMarkRead}
          onArchive={handleArchive}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Urgent: Invoice Overdue — Demo Cauvery Components')).toBeInTheDocument();
    expect(screen.getByText('Payment Received — Demo Sahyadri Engineering')).toBeInTheDocument();
    expect(screen.getByText('Promise to Pay Committed — Demo Malnad Agro Traders')).toBeInTheDocument();
    expect(screen.getByText('URGENT')).toBeInTheDocument();

    // Trigger Mark Read for unread notification
    const readButtons = screen.getAllByRole('button', { name: /read/i });
    expect(readButtons.length).toBeGreaterThan(0);
    fireEvent.click(readButtons[0]);
    expect(handleMarkRead).toHaveBeenCalledWith('notif-ka-001');

    // Trigger Archive
    const archiveButtons = screen.getAllByRole('button', { name: /archive/i });
    expect(archiveButtons.length).toBeGreaterThan(0);
    fireEvent.click(archiveButtons[0]);
    expect(handleArchive).toHaveBeenCalledWith('notif-ka-001');
  });

  it('4. NotificationPreferencesModal renders category toggles and quiet hours settings', () => {
    const handleClose = vi.fn();
    const handleSave = vi.fn();

    render(
      <NotificationPreferencesModal
        isOpen={true}
        onClose={handleClose}
        onSave={handleSave}
      />
    );

    expect(screen.getByTestId('notification-preferences-modal')).toBeInTheDocument();
    expect(screen.getByText('Notification Preferences')).toBeInTheDocument();
    expect(screen.getByText(/billing/i)).toBeInTheDocument();
    expect(screen.getByText(/payments/i)).toBeInTheDocument();
    expect(screen.getByText(/reconciliation/i)).toBeInTheDocument();
    expect(screen.getByText(/collections/i)).toBeInTheDocument();
    expect(screen.getByText('Quiet Hours (DND)')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cancel'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('5. NotificationsPage renders top-level Notification Center with KPI cards and Karnataka sample data', () => {
    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Notification Center')).toBeInTheDocument();
    expect(screen.getByText('Unread Alerts')).toBeInTheDocument();
    expect(screen.getByText('High & Urgent Priority')).toBeInTheDocument();
    expect(screen.getByText('Real-time Delivery')).toBeInTheDocument();
    expect(screen.getByText('Urgent: Invoice Overdue — Demo Cauvery Components')).toBeInTheDocument();
    expect(screen.getByText('Payment Received — Demo Sahyadri Engineering')).toBeInTheDocument();
    expect(screen.getByText('Promise to Pay Committed — Demo Malnad Agro Traders')).toBeInTheDocument();
  });
});
