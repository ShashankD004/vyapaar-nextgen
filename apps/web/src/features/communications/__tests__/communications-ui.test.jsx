import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CommunicationsDashboard } from '../CommunicationsDashboard.jsx';
import { MessageHistoryTable } from '../MessageHistoryTable.jsx';
import { SendMessageModal } from '../SendMessageModal.jsx';
import { TemplateManagementModal } from '../TemplateManagementModal.jsx';
import { CustomerPreferencesModal } from '../CustomerPreferencesModal.jsx';

const SAMPLE_DASHBOARD = {
  kpis: {
    totalRequests: 42,
    deliveredCount: 38,
    failedCount: 2,
    pendingCount: 2,
    deliveryRatePercent: 95
  },
  channelBreakdown: [
    { channel: 'email', count: 20, label: 'Email Notifications' },
    { channel: 'sms', count: 14, label: 'SMS Alerts (TRAI Compliant)' },
    { channel: 'whatsapp', count: 8, label: 'WhatsApp Business' }
  ],
  recentActivities: [
    {
      id: 'act-1',
      activity_type: 'DISPATCHED',
      description: 'SMS notification dispatched to Kavya Hegde (+919845011111)',
      created_at: '2026-11-23T10:00:00Z'
    }
  ]
};

const SAMPLE_MESSAGES = [
  {
    id: 'msg-001',
    request_reference: 'COM-202611-00001',
    channel: 'sms',
    recipient_name: 'Raghavendra Gowda',
    recipient_target: '+919845022222',
    language: 'kn',
    category: 'transactional',
    status: 'delivered',
    sent_at: '2026-11-23T10:15:00Z'
  },
  {
    id: 'msg-002',
    request_reference: 'COM-202611-00002',
    channel: 'email',
    recipient_name: 'Kavya Hegde',
    recipient_target: 'kavya.hegde@cauvery-components.example.com',
    language: 'en',
    category: 'reminder',
    status: 'sent',
    sent_at: '2026-11-23T10:20:00Z'
  }
];

const SAMPLE_TEMPLATES = [
  {
    id: 'tpl-1',
    template_code: 'INVOICE_ISSUED_KN',
    channel: 'sms',
    language: 'kn',
    body_template: 'ಗೌರವಾನ್ವಿತ {{customerName}}, ಹೊಸ ಇನ್‌ವಾಯ್ಸ್ {{invoiceNumber}} ಮೊತ್ತ ರೂ. {{totalAmount}} ಬಿಡುಗಡೆಗೊಂಡಿದೆ.'
  },
  {
    id: 'tpl-2',
    template_code: 'PAYMENT_RECEIPT_EN',
    channel: 'email',
    language: 'en',
    subject_template: 'Payment Receipt from {{organizationName}}',
    body_template: 'Dear {{customerName}}, received ₹{{amount}} for invoice {{invoiceNumber}}.'
  }
];

describe('Communications Feature UI Tests (Module 11)', () => {
  afterEach(() => {
    cleanup();
  });

  it('UI-1: CommunicationsDashboard renders KPI cards, channel distribution, and TRAI compliance', () => {
    render(<CommunicationsDashboard dashboardData={SAMPLE_DASHBOARD} />);

    expect(screen.getByText('Total Dispatched')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Successfully Delivered')).toBeInTheDocument();
    expect(screen.getByText('38')).toBeInTheDocument();
    expect(screen.getByText('95%')).toBeInTheDocument();
    expect(screen.getByText('Delivery Failures')).toBeInTheDocument();
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(2);

    // TRAI Compliance & Localization
    expect(screen.getByText('Indian Telecom & TRAI Compliance')).toBeInTheDocument();
    expect(screen.getByText('Quiet Hours Protection')).toBeInTheDocument();
    expect(screen.getByText('Multilingual Localization')).toBeInTheDocument();

    // Activities
    expect(screen.getByText('Recent Communication Activities')).toBeInTheDocument();
    expect(screen.getByText(/Kavya Hegde/i)).toBeInTheDocument();
  });

  it('UI-2: MessageHistoryTable renders Indian recipient names, references, channels, and languages', () => {
    const handleSelect = vi.fn();
    const handleCancel = vi.fn();

    render(
      <MessageHistoryTable
        messages={SAMPLE_MESSAGES}
        onSelectMessage={handleSelect}
        onCancelMessage={handleCancel}
      />
    );

    expect(screen.getByText('COM-202611-00001')).toBeInTheDocument();
    expect(screen.getByText('Raghavendra Gowda')).toBeInTheDocument();
    expect(screen.getByText('+919845022222')).toBeInTheDocument();
    expect(screen.getByText('KN (ಕನ್ನಡ)')).toBeInTheDocument();

    expect(screen.getByText('COM-202611-00002')).toBeInTheDocument();
    expect(screen.getByText('Kavya Hegde')).toBeInTheDocument();
    expect(screen.getByText('kavya.hegde@cauvery-components.example.com')).toBeInTheDocument();
  });

  it('UI-3: SendMessageModal opens, allows selecting Indian contacts, Kannada language, and dispatches message', async () => {
    const handleClose = vi.fn();
    const handleSend = vi.fn().mockResolvedValue({});

    render(
      <SendMessageModal
        isOpen={true}
        onClose={handleClose}
        onSend={handleSend}
        templates={SAMPLE_TEMPLATES}
      />
    );

    expect(screen.getByText('Compose & Dispatch Notification')).toBeInTheDocument();

    // Verify Indian contacts in selector
    expect(screen.getByText(/Kavya Hegde — Demo Cauvery Components/i)).toBeInTheDocument();

    // Dispatch message button
    const submitBtn = screen.getByText('Send Notification');
    fireEvent.click(submitBtn);

    expect(handleSend).toHaveBeenCalled();
  });

  it('UI-4: TemplateManagementModal displays multilingual templates with Kannada support', () => {
    const handleClose = vi.fn();
    const handleCreate = vi.fn();

    render(
      <TemplateManagementModal
        isOpen={true}
        onClose={handleClose}
        templates={SAMPLE_TEMPLATES}
        onCreateTemplate={handleCreate}
      />
    );

    expect(screen.getByText('Multilingual Communication Templates')).toBeInTheDocument();
    expect(screen.getByText('INVOICE_ISSUED_KN')).toBeInTheDocument();
    expect(screen.getByText(/ಗೌರವಾನ್ವಿತ/)).toBeInTheDocument();
    expect(screen.getByText('PAYMENT_RECEIPT_EN')).toBeInTheDocument();
  });

  it('UI-5: CustomerPreferencesModal updates consent and TRAI DND preferences', async () => {
    const handleClose = vi.fn();
    const handleUpdate = vi.fn().mockResolvedValue({});

    render(
      <CustomerPreferencesModal
        isOpen={true}
        onClose={handleClose}
        onUpdatePreference={handleUpdate}
      />
    );

    expect(screen.getByText('Customer Consent & Preferences')).toBeInTheDocument();
    expect(screen.getByText(/Allow Promotional Reminders/i)).toBeInTheDocument();

    const saveBtn = screen.getByText('Save Preferences');
    fireEvent.click(saveBtn);

    expect(handleUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        customer_name: 'Kavya Hegde',
        consent_status: 'opted_in',
        quiet_hours_enabled: true
      })
    );
  });
});
