import { RuleService } from '../services/rule.service.js';

export class RuleController {
  static async createRule(req, res, next) {
    try {
      const rule = await RuleService.createRule(req.organizationId, req.body, req.user);
      return res.status(201).json({
        success: true,
        data: rule,
        message: 'Collection rule created successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async getRuleById(req, res, next) {
    try {
      const rule = await RuleService.getRuleById(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: rule
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listRules(req, res, next) {
    try {
      const filters = {
        ruleType: req.query.ruleType,
        isEnabled: req.query.isEnabled !== undefined ? req.query.isEnabled === 'true' : undefined
      };
      const rules = await RuleService.listRules(req.organizationId, filters);
      return res.status(200).json({
        success: true,
        data: rules
      });
    } catch (err) {
      return next(err);
    }
  }

  static async updateRule(req, res, next) {
    try {
      const updated = await RuleService.updateRule(req.params.id, req.organizationId, req.body);
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Rule updated successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async toggleRuleStatus(req, res, next) {
    try {
      const updated = await RuleService.toggleRuleStatus(
        req.params.id,
        req.organizationId,
        req.body.isEnabled
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Rule status toggled'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async executeRule(req, res, next) {
    try {
      const result = await RuleService.executeRule(req.params.id, req.organizationId, 'manual');
      return res.status(200).json({
        success: true,
        data: result,
        message: 'Rule execution completed'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listExecutions(req, res, next) {
    try {
      const executions = await RuleService.listExecutions(req.organizationId, req.params.id);
      return res.status(200).json({
        success: true,
        data: executions
      });
    } catch (err) {
      return next(err);
    }
  }
}
