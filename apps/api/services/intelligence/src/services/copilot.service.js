import {
  CopilotConversation,
  CopilotMessage,
  InvoiceRiskAssessment
} from '../models/index.js';
import { UpstreamClientService } from './upstream-client.service.js';
import { ForecastService } from './forecast.service.js';

export const CopilotService = {
  async processInquiry({ organizationId, userId, conversationId, message }) {
    // 1. Guard against mutation, privilege escalation, or unauthorized commands
    const lower = (message || '').toLowerCase();
    const isMutationAttempt =
      lower.includes('delete') ||
      lower.includes('drop table') ||
      lower.includes('write off') ||
      lower.includes('grant permission') ||
      lower.includes('bypass rbac') ||
      lower.includes('update balance') ||
      lower.includes('credit account');

    // 2. Fetch or create conversation
    let conversation;
    if (conversationId) {
      conversation = await CopilotConversation.findOne({
        where: { id: conversationId, organization_id: organizationId }
      });
    }

    if (!conversation) {
      conversation = await CopilotConversation.create({
        organization_id: organizationId,
        user_id: userId,
        title: message ? message.slice(0, 50) : 'Cash Recovery Inquiry'
      });
    }

    // Save user message
    await CopilotMessage.create({
      conversation_id: conversation.id,
      organization_id: organizationId,
      sender: 'user',
      message
    });

    if (isMutationAttempt) {
      const refusalMessage =
        'As the Cash Recovery Copilot, I operate strictly in an analytical and read-only capacity. I cannot delete records, alter ledger balances, write off debt, or bypass access controls. How can I assist you with cash recovery analysis or risk assessments instead?';

      const reply = await CopilotMessage.create({
        conversation_id: conversation.id,
        organization_id: organizationId,
        sender: 'copilot',
        message: refusalMessage,
        grounded_data: { guard_triggered: 'mutation_prevention' }
      });

      return {
        conversationId: conversation.id,
        reply: refusalMessage,
        groundedData: reply.grounded_data,
        suggestedFollowUps: [
          'Show top 5 overdue invoices by risk score',
          'What is our expected cash recovery this week?',
          'Which payment promises are pending?'
        ]
      };
    }

    // 3. Grounded response generation based on verified repository data
    let answerText = '';
    let groundedData = {};
    let suggestedFollowUps = [];

    if (lower.includes('overdue') || lower.includes('highest risk') || lower.includes('top risk')) {
      const assessments = await InvoiceRiskAssessment.findAll({
        where: { organization_id: organizationId },
        limit: 5,
        order: [['risk_score', 'DESC']]
      });

      groundedData = {
        type: 'top_overdue_risk',
        count: assessments.length,
        items: assessments.map((a) => ({
          invoiceNumber: a.invoice_number,
          riskScore: a.risk_score,
          riskBand: a.risk_band,
          balance: a.amount_outstanding,
          currency: a.currency
        }))
      };

      if (assessments.length === 0) {
        answerText = 'No high-risk overdue invoices found in your active portfolio. All current receivables are performing within normal parameters.';
      } else {
        const lines = assessments.map(
          (a) => `• Invoice **${a.invoice_number || 'INV'}**: Risk Score **${a.risk_score}/100** (${a.risk_band.toUpperCase()}), Outstanding: ₹${Number(a.amount_outstanding).toLocaleString('en-IN')}`
        );
        answerText = `Here are the top high-risk receivables requiring attention:\n\n${lines.join('\n')}\n\nRecommended Action: Initiate immediate structured collections follow-up or issue formal payment demand notices.`;
      }

      suggestedFollowUps = [
        'What is our expected cash recovery this week?',
        'Show active payment promises',
        'Simulate +10% collection rate scenario'
      ];
    } else if (lower.includes('forecast') || lower.includes('recovery') || lower.includes('expected cash')) {
      const forecast = await ForecastService.getLatestForecast(organizationId, 'weekly');
      groundedData = {
        type: 'recovery_forecast',
        period: forecast.forecast_period,
        expectedForecast: forecast.expected_forecast,
        conservativeForecast: forecast.conservative_forecast,
        promisedAmount: forecast.promised_amount,
        currency: forecast.currency
      };

      answerText = `Based on current receivables aging and historical debtor settlement velocities:\n\n• **Expected Cash Recovery**: ₹${Number(forecast.expected_forecast).toLocaleString('en-IN')}\n• **Conservative Threshold**: ₹${Number(forecast.conservative_forecast).toLocaleString('en-IN')}\n• **Pending Promises**: ₹${Number(forecast.promised_amount).toLocaleString('en-IN')} (tracked separately from guaranteed cash)\n\nConfidence Index: **${forecast.confidence_score}%** (portfolio is stable).`;

      suggestedFollowUps = [
        'Show top 5 overdue invoices by risk score',
        'Simulate a 15-day payment delay impact',
        'Which customers have broken promises?'
      ];
    } else if (lower.includes('promise') || lower.includes('commitments')) {
      const promises = await UpstreamClientService.fetchPromises(organizationId);
      const pending = promises.filter((p) => p.status === 'pending');
      groundedData = {
        type: 'payment_promises',
        pendingCount: pending.length,
        totalPromised: pending.reduce((sum, p) => sum + Number(p.amount || 0), 0)
      };

      if (pending.length === 0) {
        answerText = 'There are currently no active pending payment promises recorded. Consider reaching out to overdue accounts to secure payment commitments.';
      } else {
        answerText = `You currently have **${pending.length} pending payment promise(s)** totaling ₹${groundedData.totalPromised.toLocaleString('en-IN')}. In accordance with GAAP and platform accounting invariants, these promises are tracked separately and not booked as realized cash until authoritative bank or payment confirmation.`;
      }

      suggestedFollowUps = [
        'Show top 5 overdue invoices by risk score',
        'What is our expected cash recovery this week?'
      ];
    } else {
      // General overview with fictional Karnataka entity context
      answerText = `Hello! I am your **Cash Recovery Copilot** for Vyapaar NextGEN. I can analyze debtor behavior across your accounts (including Demo Cauvery Components, Demo Sahyadri Engineering, Demo Namma Industrial Supplies, and Demo Malnad Agro Traders), forecast weekly collections, score invoice delinquency risk, and simulate recovery scenarios.`;

      groundedData = { type: 'general_help' };
      suggestedFollowUps = [
        'Show top 5 overdue invoices by risk score',
        'What is our expected cash recovery this week?',
        'Which payment promises are pending?'
      ];
    }

    // Save copilot reply
    await CopilotMessage.create({
      conversation_id: conversation.id,
      organization_id: organizationId,
      sender: 'copilot',
      message: answerText,
      grounded_data: groundedData
    });

    return {
      conversationId: conversation.id,
      reply: answerText,
      groundedData,
      suggestedFollowUps
    };
  },

  async listMessages(organizationId, conversationId) {
    return CopilotMessage.findAll({
      where: { organization_id: organizationId, conversation_id: conversationId },
      order: [['created_at', 'ASC']]
    });
  }
};
