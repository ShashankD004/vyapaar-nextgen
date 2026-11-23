import { AgingEngine } from '../rules/aging-engine.js';
import { upstreamClient } from './upstream-client.service.js';

export class AgingService {
  static async getAgingReport(organizationId, asOfDate = new Date(), token = null) {
    const invoices = await upstreamClient.listInvoices(organizationId, {}, token);
    return AgingEngine.analyzeReceivables(invoices, asOfDate);
  }
}
