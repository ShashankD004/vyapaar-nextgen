import {
  InvoiceRiskAssessment,
  CustomerIntelligenceProfile,
  IntelligenceRecommendation,
  OutboxEvent
} from '../models/index.js';
import { calculateInvoiceRisk } from '../engines/invoice-risk.engine.js';
import { calculateCustomerBehaviour } from '../engines/customer-behaviour.engine.js';
import { generateRecommendations } from '../engines/recommendations.engine.js';
import { UpstreamClientService } from './upstream-client.service.js';
import { DOMAIN_EVENTS, ROUTING_KEYS } from '../constants/intelligence.constants.js';
import { NotFoundError } from '@vyapaar/shared';

export const RiskService = {
  async assessInvoiceRisk(organizationId, invoiceId) {
    const invoice = await UpstreamClientService.fetchInvoiceById(organizationId, invoiceId);
    if (!invoice) {
      throw new NotFoundError(`Invoice ${invoiceId} not found`);
    }

    // Get customer profile
    const customerProfile = await CustomerIntelligenceProfile.findOne({
      where: { organization_id: organizationId, customer_id: invoice.customer_id }
    });

    const promises = await UpstreamClientService.fetchPromises(organizationId);
    const brokenPromisesCount = promises.filter(
      (p) => p.invoice_id === invoiceId && p.status === 'broken'
    ).length;

    const disputes = await UpstreamClientService.fetchDisputes(organizationId);
    const activeDisputesCount = disputes.filter(
      (d) => d.invoice_id === invoiceId && d.status === 'open'
    ).length;

    const assessment = calculateInvoiceRisk({
      invoice,
      customerProfile,
      brokenPromisesCount,
      activeDisputesCount,
      daysSinceLastActivity: 5
    });

    // Upsert risk assessment record
    let record = await InvoiceRiskAssessment.findOne({
      where: { organization_id: organizationId, invoice_id: invoiceId }
    });

    if (record) {
      await record.update({
        risk_score: assessment.riskScore,
        risk_band: assessment.riskBand,
        factor_scores: assessment.factorScores,
        recommendation_summary: assessment.recommendationSummary,
        amount_outstanding: invoice.balance_due || invoice.amount_outstanding || 0,
        assessed_at: new Date()
      });
    } else {
      record = await InvoiceRiskAssessment.create({
        organization_id: organizationId,
        invoice_id: invoiceId,
        customer_id: invoice.customer_id,
        invoice_number: invoice.invoice_number,
        currency: invoice.currency || 'INR',
        amount_outstanding: invoice.balance_due || invoice.amount_outstanding || 0,
        risk_score: assessment.riskScore,
        risk_band: assessment.riskBand,
        factor_scores: assessment.factorScores,
        recommendation_summary: assessment.recommendationSummary,
        assessed_at: new Date()
      });
    }

    // Generate actionable recommendations
    const customer = await UpstreamClientService.fetchCustomerById(organizationId, invoice.customer_id);
    const generatedRecs = generateRecommendations({
      invoice,
      riskAssessment: assessment,
      customerName: customer?.customer_name || 'Valued Customer'
    });

    for (const rec of generatedRecs) {
      const existing = await IntelligenceRecommendation.findOne({
        where: {
          organization_id: organizationId,
          target_id: rec.target_id,
          recommendation_type: rec.recommendation_type,
          status: 'pending'
        }
      });

      if (!existing) {
        await IntelligenceRecommendation.create({
          organization_id: organizationId,
          target_type: rec.target_type,
          target_id: rec.target_id,
          title: rec.title,
          recommendation_type: rec.recommendation_type,
          priority: rec.priority,
          rationale: rec.rationale,
          suggested_action: rec.suggested_action,
          status: 'pending'
        });
      }
    }

    // Outbox Event
    await OutboxEvent.create({
      organization_id: organizationId,
      event_type: DOMAIN_EVENTS.RISK_ASSESSED,
      routing_key: ROUTING_KEYS.RISK_ASSESSED,
      aggregate_type: 'invoice_risk_assessment',
      aggregate_id: record.id,
      payload: {
        specversion: '1.0',
        id: record.id,
        source: '/vyapaar/intelligence',
        type: DOMAIN_EVENTS.RISK_ASSESSED,
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          invoiceId,
          riskScore: assessment.riskScore,
          riskBand: assessment.riskBand,
          organizationId
        }
      }
    });

    return record;
  },

  async listAssessments(organizationId, { limit = 50, riskBand } = {}) {
    const where = { organization_id: organizationId };
    if (riskBand) where.risk_band = riskBand;

    return InvoiceRiskAssessment.findAll({
      where,
      limit,
      order: [['risk_score', 'DESC']]
    });
  },

  async getAssessment(organizationId, id) {
    const record = await InvoiceRiskAssessment.findOne({
      where: { organization_id: organizationId, id }
    });
    if (!record) throw new NotFoundError('Risk assessment not found');
    return record;
  },

  async updateCustomerProfile(organizationId, customerId) {
    const invoices = (await UpstreamClientService.fetchInvoices(organizationId)).filter(
      (i) => i.customer_id === customerId
    );
    const promises = (await UpstreamClientService.fetchPromises(organizationId)).filter(
      (p) => p.customer_id === customerId
    );

    const outstandingBalance = invoices.reduce(
      (sum, i) => sum + Number(i.balance_due || i.amount_outstanding || 0),
      0
    );

    const behaviour = calculateCustomerBehaviour({
      invoices,
      promises,
      outstandingBalance
    });

    let profile = await CustomerIntelligenceProfile.findOne({
      where: { organization_id: organizationId, customer_id: customerId }
    });

    if (profile) {
      await profile.update({
        ...behaviour,
        calculated_at: new Date()
      });
    } else {
      profile = await CustomerIntelligenceProfile.create({
        organization_id: organizationId,
        customer_id: customerId,
        ...behaviour,
        calculated_at: new Date()
      });
    }

    return profile;
  }
};
