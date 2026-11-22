import { StatementService } from '../services/statement.service.js';
import { uploadStatementSchema } from '../validators/reconciliation.validator.js';

export const statementController = {
  async inspect(req, res, next) {
    try {
      let content = null;
      if (req.file) {
        content = req.file.buffer;
      } else if (req.body.csv_content) {
        content = req.body.csv_content;
      } else {
        const err = new Error('No file uploaded or csv_content provided');
        err.statusCode = 400;
        throw err;
      }

      const result = await StatementService.inspectStatement(content, req.body.file_format || 'csv');
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  async upload(req, res, next) {
    try {
      // Validate metadata
      const rawData = req.body.data ? JSON.parse(req.body.data) : req.body;
      const parsed = uploadStatementSchema.parse(rawData);

      let fileContent = null;
      let fileName = null;

      if (req.file) {
        fileContent = req.file.buffer;
        fileName = req.file.originalname;
      } else if (parsed.csv_content) {
        fileContent = parsed.csv_content;
        fileName = `statement_${Date.now()}.csv`;
      } else {
        const err = new Error('No file uploaded or csv_content provided in request');
        err.statusCode = 400;
        throw err;
      }

      const result = await StatementService.uploadAndProcessStatement(
        req.organizationId,
        req.user,
        parsed,
        fileContent,
        fileName
      );

      return res.status(201).json({
        success: true,
        message: 'Bank statement uploaded and processed successfully',
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const filters = {
        bankAccountId: req.query.bank_account_id,
        processingStatus: req.query.processing_status,
        reconciliationStatus: req.query.reconciliation_status,
        search: req.query.search
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await StatementService.listStatements(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.statements,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const statement = await StatementService.getStatement(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: statement
      });
    } catch (err) {
      next(err);
    }
  },

  async getImportSummary(req, res, next) {
    try {
      const summary = await StatementService.getImportSummary(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: summary
      });
    } catch (err) {
      next(err);
    }
  },

  async getTransactions(req, res, next) {
    try {
      const filters = {
        matchingStatus: req.query.matching_status,
        transactionType: req.query.transaction_type,
        search: req.query.search
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await StatementService.getStatementTransactions(
        req.params.id,
        req.organizationId,
        filters,
        pagination
      );

      return res.status(200).json({
        success: true,
        data: result.transactions,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  }
};
