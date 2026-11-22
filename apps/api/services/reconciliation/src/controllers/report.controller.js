import { ReportService } from '../services/report.service.js';

export const reportController = {
  async getDashboardSummary(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      const summary = await ReportService.getDashboardSummary(req.organizationId, authHeader);
      return res.status(200).json({
        success: true,
        data: summary
      });
    } catch (err) {
      next(err);
    }
  },

  async getUnmatchedTransactions(req, res, next) {
    try {
      const filters = {
        bankAccountId: req.query.bank_account_id,
        transactionType: req.query.transaction_type,
        currency: req.query.currency
      };
      const transactions = await ReportService.getUnmatchedTransactionsReport(req.organizationId, filters);
      return res.status(200).json({
        success: true,
        data: transactions
      });
    } catch (err) {
      next(err);
    }
  },

  async getDiscrepancies(req, res, next) {
    try {
      const filters = {
        resolutionStatus: req.query.resolution_status,
        severity: req.query.severity
      };
      const discrepancies = await ReportService.getDiscrepanciesReport(req.organizationId, filters);
      return res.status(200).json({
        success: true,
        data: discrepancies
      });
    } catch (err) {
      next(err);
    }
  }
};
