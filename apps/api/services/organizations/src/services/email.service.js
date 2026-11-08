import { config } from '../config/env.js';

export class EmailService {
  constructor() {
    this.sentEmails = [];
  }

  async sendEmail({ to, subject, type, data }) {
    const emailRecord = {
      messageId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      to,
      subject,
      type,
      data,
      timestamp: new Date().toISOString()
    };

    if (config.isProduction && !config.emailSimulator) {
      return { messageId: emailRecord.messageId, status: 'dispatched' };
    }

    this.sentEmails.push(emailRecord);
    return { messageId: emailRecord.messageId, status: 'simulated' };
  }

  async sendOrganizationInvitation({ email, organizationName, invitedByEmail, token, role }) {
    const inviteUrl = `http://localhost:5173/invitations/accept?token=${token}`;
    return this.sendEmail({
      to: email,
      subject: `You have been invited to join ${organizationName} on Vyapaar NextGEN`,
      type: 'organization_invitation',
      data: {
        organizationName,
        invitedByEmail,
        role,
        token,
        inviteUrl
      }
    });
  }

  getRecentEmails() {
    return [...this.sentEmails];
  }

  clear() {
    this.sentEmails = [];
  }
}

export const emailService = new EmailService();

