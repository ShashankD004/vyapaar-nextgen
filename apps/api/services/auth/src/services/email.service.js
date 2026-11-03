import { config } from '../config/env.js';

export class EmailService {
  constructor() {
    this.sentEmails = [];
  }

  /**
   * Dispatches an email or records it in the local simulator.
   * @param {object} options
   * @param {string} options.to
   * @param {string} options.subject
   * @param {string} options.type
   * @param {object} options.data
   * @returns {Promise<{ messageId: string, status: string }>}
   */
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
      // Production email delivery provider would be invoked here
      return { messageId: emailRecord.messageId, status: 'dispatched' };
    }

    // Local / Test simulator
    this.sentEmails.push(emailRecord);
    return { messageId: emailRecord.messageId, status: 'simulated' };
  }

  /**
   * Sends an account email verification email.
   * @param {object} params
   * @param {string} params.email
   * @param {string} params.firstName
   * @param {string} params.token
   */
  async sendVerificationEmail({ email, firstName, token }) {
    const verificationUrl = `http://localhost:5173/verify-email?token=${token}`;
    return this.sendEmail({
      to: email,
      subject: 'Verify your Vyapaar NextGEN account',
      type: 'email_verification',
      data: {
        firstName,
        token,
        verificationUrl
      }
    });
  }

  /**
   * Sends a password reset email.
   * @param {object} params
   * @param {string} params.email
   * @param {string} params.firstName
   * @param {string} params.token
   */
  async sendPasswordResetEmail({ email, firstName, token }) {
    const resetUrl = `http://localhost:5173/reset-password?token=${token}`;
    return this.sendEmail({
      to: email,
      subject: 'Reset your Vyapaar NextGEN password',
      type: 'password_reset',
      data: {
        firstName,
        token,
        resetUrl
      }
    });
  }

  getSentEmails() {
    return [...this.sentEmails];
  }

  clearSentEmails() {
    this.sentEmails = [];
  }
}

export const emailService = new EmailService();

