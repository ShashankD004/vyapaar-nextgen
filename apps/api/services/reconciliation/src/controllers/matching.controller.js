import { MatchingService } from '../services/matching.service.js';
import {
  createManualMatchSchema,
  runAutoMatchingSchema,
  reverseMatchSchema
} from '../validators/reconciliation.validator.js';

export const matchingController = {
  async getCandidates(req, res, next) {
    try {
      const txId = req.params.id || req.query.transaction_id || req.query.transactionId;
      if (!txId) {
        const err = new Error('transaction_id is required');
        err.statusCode = 400;
        throw err;
      }
      const authHeader = req.headers.authorization;
      const result = await MatchingService.getCandidatesForTransaction(
        txId,
        req.organizationId,
        authHeader
      );
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  async listMatches(req, res, next) {
    try {
      const filters = {
        matchStatus: req.query.status || req.query.match_status,
        matchType: req.query.type || req.query.match_type,
        sessionId: req.query.session_id
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };
      const result = await MatchingService.listMatches(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.matches,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  },

  async createMatch(req, res, next) {
    try {
      const parsed = createManualMatchSchema.parse(req.body);
      const authHeader = req.headers.authorization;
      const match = await MatchingService.createManualMatch(
        req.organizationId,
        req.user,
        parsed,
        authHeader
      );
      return res.status(201).json({
        success: true,
        message: 'Reconciliation match created successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  },

  async runAutoMatching(req, res, next) {
    try {
      const parsed = runAutoMatchingSchema.parse(req.body);
      const authHeader = req.headers.authorization;
      const result = await MatchingService.runAutomaticMatching(
        req.organizationId,
        req.user,
        parsed,
        authHeader
      );
      return res.status(200).json({
        success: true,
        message: `Auto-matching complete: ${result.autoMatchesCount} matched, ${result.reviewRequiredCount} need review.`,
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  async approveMatch(req, res, next) {
    try {
      const match = await MatchingService.approveMatch(
        req.params.id,
        req.organizationId,
        req.user,
        req.correlationId
      );
      return res.status(200).json({
        success: true,
        message: 'Match approved successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  },

  async reverseMatch(req, res, next) {
    try {
      const parsed = reverseMatchSchema.parse(req.body);
      const match = await MatchingService.reverseMatch(
        req.params.id,
        req.organizationId,
        req.user,
        parsed.reversal_reason,
        req.correlationId
      );
      return res.status(200).json({
        success: true,
        message: 'Reconciliation match reversed successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  }
};
